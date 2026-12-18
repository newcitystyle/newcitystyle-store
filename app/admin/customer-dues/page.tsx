"use client";





import { useCallback, useEffect, useMemo, useRef, useState } from "react";


import { ncsOwnerCloudFetch } from "@/lib/ncs-owner-cloud-fetch";
import { ncsReadWithOfflineSnapshot } from "@/lib/ncs-unified-offline-read"; // NCS_V270_UNIFIED_OFFLINE_READ






type CreditAccount = {

  id: number;

  __ncs_epoch_sale_id?: string;

  __ncs_epoch_revision?: number;
  __ncs_legacy_snapshot?: boolean;

  customer_id?: number | null;

  customer_name?: string | null;

  customer_phone?: string | null;

  customer_email?: string | null;

  customer_address?: string | null;

  credit_limit?: number | string | null;

  total_credit_given?: number | string | null;

  total_credit_paid?: number | string | null;

  current_balance?: number | string | null;

  last_credit_date?: string | null;

  last_payment_date?: string | null;

  next_due_date?: string | null;

  is_blocked?: boolean | null;

  is_active?: boolean | null;

  notes?: string | null;

  created_at?: string | null;

  updated_at?: string | null;

};



type CreditTransaction = {

  id: number;

  credit_account_id?: number | null;

  customer_id?: number | null;

  customer_phone?: string | null;

  sale_id?: string | number | null;

  transaction_type?: string | null;

  amount_change?: number | string | null;

  balance_before?: number | string | null;

  balance_after?: number | string | null;

  payment_method?: string | null;

  reference_number?: string | null;

  due_date?: string | null;

  description?: string | null;

  notes?: string | null;

  received_by?: string | null;

  created_at?: string | null;

};



type ReminderLog = {

  id: number;

  credit_account_id?: number | null;

  customer_id?: number | null;

  customer_name?: string | null;

  customer_phone?: string | null;

  outstanding_balance?: number | string | null;

  due_date?: string | null;

  reminder_type?: string | null;

  reminder_status?: string | null;

  message_text?: string | null;

  sent_by?: string | null;

  sent_at?: string | null;

  created_at?: string | null;

};



type AccountFilter = "all" | "due" | "overdue" | "blocked" | "clear";



const ROYAL_BLUE = "#0A2E73";

const DEEP_BLUE = "#03153F";

const GOLD = "#D4AF37";

const IVORY = "#F8F4EC";



function toNumber(value: number | string | null | undefined, fallback = 0) {

  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : fallback;

}



function formatCurrency(value: number) {

  return new Intl.NumberFormat("en-IN", {

    style: "currency",

    currency: "INR",

    maximumFractionDigits: 2,

  }).format(value);

}



function formatDate(value?: string | null) {

  if (!value) return "—";



  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";



  return new Intl.DateTimeFormat("en-IN", {

    day: "2-digit",

    month: "short",

    year: "numeric",

  }).format(date);

}



function normalize(value: string | null | undefined) {

  return value?.trim().toLowerCase() || "";

}



function isOverdue(account: CreditAccount) {

  const balance = toNumber(account.current_balance);

  if (balance <= 0 || !account.next_due_date) return false;



  const dueDate = new Date(account.next_due_date);

  const today = new Date();



  dueDate.setHours(0, 0, 0, 0);

  today.setHours(0, 0, 0, 0);



  return dueDate.getTime() < today.getTime();

}



export default function CustomerDuesPage() {

  const [accounts, setAccounts] = useState<CreditAccount[]>([]);
  const [snapshotLoadedV66, setSnapshotLoadedV66] = useState(false);

  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);

  const [reminderLogs, setReminderLogs] = useState<ReminderLog[]>([]);



  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");

  const [notice, setNotice] = useState("");



  const [searchQuery, setSearchQuery] = useState("");

  const [filter, setFilter] = useState<AccountFilter>("due");



  const [selectedAccount, setSelectedAccount] =

    useState<CreditAccount | null>(null);

  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const [paymentAmount, setPaymentAmount] = useState(0);

  const [paymentMethod, setPaymentMethod] = useState("cash");

  const [referenceNumber, setReferenceNumber] = useState("");

  const [paymentNotes, setPaymentNotes] = useState("");

  const [savingPayment, setSavingPayment] = useState(false);
  const ncsV270CachedRef = useRef(false);
  const collectionAttemptRef = useRef<{ fingerprint: string; requestId: string } | null>(null);

  const [whatsAppSendingAccountId, setWhatsAppSendingAccountId] =

    useState<number | null>(null);



  const loadData = useCallback(async (showRefresh = false) => {

    if (showRefresh) {

      setRefreshing(true);

    } else {

      setLoading(true);

    }



    setErrorMessage("");



    try {
      // Prefer the canonical V69 account read. Keep V272 as an authenticated
      // compatibility fallback; neither endpoint creates or replays a credit bill.
      const validLedger = (value: unknown): boolean => {
        const x = value as {ok?:boolean;source?:string;accounts?:unknown;transactions?:unknown}|null;
        return x?.ok===true && x.source==="SUPABASE_ACCOUNTS_V69" &&
          Array.isArray(x.accounts) && Array.isArray(x.transactions);
      };
      const readLiveLedger = async (): Promise<Response> => {
        // Each refresh gets a distinct GET key, avoiding V56's temporary failure
        // memoization while preserving its authentication and write safeguards.
        const nonce = Date.now().toString(36);
        const paths = [
          `/api/ncs-core-cloud/v1/admin/accounts-v69?kind=dues&_refresh=${nonce}`,
          `/api/ncs-core-cloud/v1/admin/financial-read-v272?kind=dues&_refresh=${nonce}`,
        ];
        let last: Response | null = null;
        for (const path of paths) {
          try {
            const response = await ncsOwnerCloudFetch(path, {
              cache: "no-store", signal: AbortSignal.timeout(20000),
            });
            const body: unknown = await response.clone().json().catch(() => null);
            if (response.ok && validLedger(body)) return response;
            last = response;
            // Do not turn an owner login failure into a cached financial snapshot.
            if (response.status === 401 || response.status === 403) continue;
          } catch (error) {
            console.warn("NCS_V69_LEDGER_READ_RETRY", path, error);
          }
        }
        return last ?? new Response(JSON.stringify({ok:false,error:"V69_LIVE_LEDGER_UNREACHABLE"}),
          {status:503,headers:{"content-type":"application/json"}});
      };
      const snapshot = await ncsReadWithOfflineSnapshot("accounts:dues", readLiveLedger, validLedger);
      ncsV270CachedRef.current = snapshot.mode === "offline_snapshot";
      const response = snapshot.response;
      setErrorMessage(snapshot.mode === "offline_snapshot" ? "OFFLINE SNAPSHOT — customer dues may be outdated. Payments require verified live data." : "");
      const result = await response.json().catch(() => null) as {
        ok?:boolean;source?:string;accounts?:CreditAccount[];transactions?:CreditTransaction[];reminder_logs?:ReminderLog[];
      }|null;
      if (!response.ok || result?.ok !== true || result.source !== "SUPABASE_ACCOUNTS_V69" || !Array.isArray(result.accounts) || !Array.isArray(result.transactions)) throw new Error("Customer balances could not be loaded.");
      setSnapshotLoadedV66(true);
      setAccounts(result.accounts);
      setTransactions(Array.isArray(result.transactions) ? result.transactions : []);
      setReminderLogs(Array.isArray(result.reminder_logs) ? result.reminder_logs : []);
    } catch (error) {

      console.error(error);

      setErrorMessage(

        error instanceof Error

          ? error.message

          : "Unable to load customer credit accounts.",

      );

    } finally {

      setLoading(false);

      setRefreshing(false);

    }

  }, []);



  useEffect(() => {

    loadData();

  }, [loadData]);

  // A desktop left open overnight must not permanently display yesterday's dues.
  useEffect(() => {
    const reconnect = () => { if (navigator.onLine) void loadData(true); };
    const visible = () => { if (document.visibilityState === "visible" && navigator.onLine) void loadData(true); };
    window.addEventListener("online", reconnect);
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.removeEventListener("online", reconnect);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [loadData]);



  const filteredAccounts = useMemo(() => {

    const query = normalize(searchQuery);



    return accounts.filter((account) => {

      const balance = toNumber(account.current_balance);

      const overdue = isOverdue(account);



      const matchesSearch =

        !query ||

        [

          account.customer_name,

          account.customer_phone,

          account.customer_email,

          account.customer_address,

          account.customer_id ? String(account.customer_id) : "",

        ]

          .join(" ")

          .toLowerCase()

          .includes(query);



      const matchesFilter =

        filter === "all" ||

        (filter === "due" && balance > 0) ||

        (filter === "overdue" && overdue) ||

        (filter === "blocked" && account.is_blocked === true) ||

        (filter === "clear" && balance <= 0);



      return matchesSearch && matchesFilter;

    }).sort((a, b) =>
      toNumber(b.current_balance) - toNumber(a.current_balance) ||
      (a.customer_name || "").localeCompare(b.customer_name || "", "en-IN")
    );

  }, [accounts, filter, searchQuery]);



  // Presentation grouping only: keep the original ledger records intact so that
  // each payment still targets its own verified sale. Do not fabricate a ledger.
  const groupedAccounts = useMemo(() => {
    const groups = new Map<string, { key: string; label: string; phone: string; accounts: CreditAccount[]; total: number }>();
    filteredAccounts.forEach((account) => {
      const digits = (account.customer_phone || "").replace(/\D/g, "");
      const phone = digits.length >= 10 ? digits.slice(-10) : "";
      const originalName = (account.customer_name || "").replace(/\s+•\s+.*$/, "").trim();
      // Never coalesce different customers just because both lack a phone.
      // Prefer a verified phone; if absent, group records only by explicit customer ID.
      // Never combine separate customers merely because their names match.
      const customerId = String(account.customer_id ?? "").trim();
      const key = phone ? `phone:${phone}` : customerId ? `customer:${customerId}` : `record:${account.id}`;
      let group = groups.get(key);
      if (!group) {
        group = { key, label: originalName || "Unnamed Customer", phone, accounts: [], total: 0 };
        groups.set(key, group);
      }
      group.accounts.push(account);
      group.total += Math.max(0, toNumber(account.current_balance));
      if (account.__ncs_legacy_snapshot && originalName) group.label = originalName;
    });
    return [...groups.values()].sort((a,b) => b.total-a.total || a.label.localeCompare(b.label, "en-IN"));
  }, [filteredAccounts]);

  const statistics = useMemo(() => {

    const totalCreditGiven = accounts.reduce(

      (sum, account) => sum + toNumber(account.total_credit_given),

      0,

    );



    const totalCreditPaid = accounts.reduce(

      (sum, account) => sum + toNumber(account.total_credit_paid),

      0,

    );



    const totalBalance = accounts.reduce(

      (sum, account) => sum + toNumber(account.current_balance),

      0,

    );
    const legacyOpening = accounts.filter(a=>a.__ncs_legacy_snapshot).reduce((s,a)=>s+toNumber(a.current_balance),0);
    const verifiedEpoch = accounts.filter(a=>Boolean(a.__ncs_epoch_sale_id)).reduce((s,a)=>s+toNumber(a.current_balance),0);



    return {

      customers: accounts.length,

      totalCreditGiven,

      totalCreditPaid,

      totalBalance,
      legacyOpening,
      verifiedEpoch,

      overdue: accounts.filter(isOverdue).length,

      blocked: accounts.filter((account) => account.is_blocked === true).length,

    };

  }, [accounts]);



  const selectedTransactions = useMemo(() => {

    if (!selectedAccount) return [];



    return transactions.filter(

      (transaction) =>

        transaction.credit_account_id === selectedAccount.id ||

        (selectedAccount.customer_id &&

          transaction.customer_id === selectedAccount.customer_id),

    );

  }, [selectedAccount, transactions]);



  const selectedReminders = useMemo(() => {

    if (!selectedAccount) return [];



    return reminderLogs.filter(

      (log) =>

        log.credit_account_id === selectedAccount.id ||

        (selectedAccount.customer_id &&

          log.customer_id === selectedAccount.customer_id),

    );

  }, [reminderLogs, selectedAccount]);



  function openPaymentModal(account: CreditAccount) {

    setSelectedAccount(account);

    // Safety: never prefill the full due amount.
    // The owner must enter the exact amount actually received,
    // or explicitly use the "Pay Full Due" helper button.
    setPaymentAmount(0);

    setPaymentMethod("cash");

    setReferenceNumber("");

    setPaymentNotes("");

    setShowPaymentModal(true);

  }



  async function savePayment() {

    if (!selectedAccount || savingPayment) return;



    const paymentAccount = selectedAccount;

    const currentBalance = toNumber(paymentAccount.current_balance);

    const amount = paymentAmount;



    if (!Number.isFinite(amount) || amount <= 0 || Math.abs(amount*100-Math.round(amount*100))>0.00001) {

      setNotice("Enter a valid payment amount.");

      window.setTimeout(() => setNotice(""), 3000);

      return;

    }



    if (amount > currentBalance) {

      setNotice(

        `Payment cannot exceed current due of ${formatCurrency(

          currentBalance,

        )}.`,

      );

      window.setTimeout(() => setNotice(""), 3500);

      return;

    }



    // Extra safety for full settlement:
    // even if the full amount was entered manually, require one more confirmation.
    if (Math.abs(amount - currentBalance) < 0.005) {

      const confirmed = window.confirm(

        `Confirm full payment of ${formatCurrency(currentBalance)} for ${

          paymentAccount.customer_name || "this customer"

        }? This will make the current due ₹0.`,

      );



      if (!confirmed) return;

    }



    if (ncsV270CachedRef.current) { setErrorMessage("OFFLINE SNAPSHOT: payment cannot be recorded without verified live balances."); return; }
    setSavingPayment(true);



    try {

      if (!["cash", "upi", "card"].includes(paymentMethod)) {
        throw new Error("This online ledger supports Cash, UPI or Card receipts only.");
      }
      const isLegacy = true;
      const pendingKey = `ncs-v69-customer-pending-${paymentAccount.id}`;
      const detail = JSON.stringify([amount.toFixed(2),paymentMethod,referenceNumber.trim(),paymentNotes.trim()]);
      let saved: {requestId:string; expectedDue:string; detail:string}|null = null;
      try { saved = JSON.parse(sessionStorage.getItem(pendingKey)||"null"); } catch { throw new Error("Pending receipt could not be read. Keep this browser open."); }
      if(saved && saved.detail!==detail) throw new Error("Retry the pending payment with its original details before changing it.");
      if(!saved){saved={requestId:crypto.randomUUID(),expectedDue:currentBalance.toFixed(2),detail};sessionStorage.setItem(pendingKey,JSON.stringify(saved));}
      const response = await ncsOwnerCloudFetch("/api/ncs-core-cloud/v1/admin/accounts-v69", {
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({kind:"customer",accountId:paymentAccount.id,requestId:saved.requestId,
          expectedDue:saved.expectedDue,phone:paymentAccount.customer_phone||"",amount:amount.toFixed(2),
          method:paymentMethod,reference:referenceNumber.trim(),notes:paymentNotes.trim()}),signal:AbortSignal.timeout(20000),
      });
      const result = await response.json().catch(() => null) as {
        ok?: boolean; due?: number; error?: string; status?: string; duplicate?: boolean;
      } | null;
      if (!response.ok || result?.ok !== true || (isLegacy && result.status !== "verified")) {
        if(response.status===409 && result?.error==='DUE_CHANGED_REFRESH'){
          setShowPaymentModal(false);
      try { sessionStorage.removeItem(pendingKey); } catch {}setShowPaymentModal(false);await loadData(true);
        }
        throw new Error(result?.error || `CLOUD_COLLECTION_${response.status}`);
      }
      // A retried, previously confirmed request must not send a second WhatsApp.
      const alreadyProcessed = isLegacy && result.duplicate === true;

      collectionAttemptRef.current = null;
      setShowPaymentModal(false);
      try { sessionStorage.removeItem(pendingKey); } catch {}
      try { localStorage.setItem("ncs_cloud_sale_posted_local_v1",String(Date.now())); } catch {}

      const remainingDue = Math.max(

        0,

        toNumber(result.due, currentBalance - amount),

      );



      let whatsAppConfirmationSent = false;

      let whatsAppConfirmationError = "";



      const digits = (paymentAccount.customer_phone || "").replace(/\D/g, "");

      const recipientPhone =

        digits.length === 10 ? `91${digits}` : digits;



      if (!alreadyProcessed && recipientPhone.length >= 10 && recipientPhone.length <= 15) {

        try {

          const whatsAppResponse = await fetch(

            "/api/whatsapp/customer-message",

            {

              method: "POST",

              headers: {

                "Content-Type": "application/json",

              },

              body: JSON.stringify({

                type: "PAYMENT_RECEIVED",

                to: recipientPhone,

                customerName:

                  paymentAccount.customer_name || "Customer",

                amount,

                remainingDue,

                paymentMethod: paymentMethod.toUpperCase(),

              }),

            },

          );



          const whatsAppResult = (await whatsAppResponse.json()) as {

            success?: boolean;

            directWhatsAppSent?: boolean;

            error?: string;

            metaErrorMessage?: string | null;

            metaErrorDetails?: string | null;

          };



          if (

            whatsAppResponse.ok &&

            whatsAppResult.success === true &&

            whatsAppResult.directWhatsAppSent === true

          ) {

            whatsAppConfirmationSent = true;

          } else {

            whatsAppConfirmationError =

              whatsAppResult.error ||

              whatsAppResult.metaErrorDetails ||

              whatsAppResult.metaErrorMessage ||

              "WhatsApp payment confirmation could not be sent.";

          }

        } catch (whatsAppError) {

          console.error(

            "Payment saved, but WhatsApp confirmation failed:",

            whatsAppError,

          );

          whatsAppConfirmationError =

            whatsAppError instanceof Error

              ? whatsAppError.message

              : "WhatsApp payment confirmation could not be sent.";

        }

      } else if (alreadyProcessed) {
        whatsAppConfirmationError = "receipt was already saved; duplicate WhatsApp skipped";
      } else {
        whatsAppConfirmationError = "customer phone number is missing or invalid";

      }



      setShowPaymentModal(false);

      setSelectedAccount(null);

      setPaymentAmount(0);

      setReferenceNumber("");

      setPaymentNotes("");



      const paymentSavedMessage = remainingDue <= 0.005

        ? "Customer due fully settled successfully."

        : `Partial payment saved. Remaining due: ${formatCurrency(

            remainingDue,

          )}.`;



      setNotice(

        whatsAppConfirmationSent

          ? `${paymentSavedMessage} Telugu WhatsApp payment confirmation sent.`

          : `${paymentSavedMessage} WhatsApp confirmation not sent${

              whatsAppConfirmationError

                ? `: ${whatsAppConfirmationError}`

                : "."

            }`,

      );



      window.setTimeout(() => setNotice(""), 6000);

      await loadData(true);

    } catch (error) {

      console.error("Customer payment error:", error);



      const message =

        typeof error === "object" &&

        error !== null &&

        "message" in error

          ? String(

              (error as { message?: unknown }).message ||

                "Unable to save customer payment.",

            )

          : "Unable to save customer payment.";



      setNotice(message);

      window.setTimeout(() => setNotice(""), 4000);

    } finally {

      setSavingPayment(false);

    }

  }



  async function toggleBlocked(account: CreditAccount) {

    if (account.__ncs_epoch_sale_id) {
      setNotice("Customer blocking needs a reconciled credit account; bill collection is available online.");
      return;
    }

    try {

      const response=await ncsOwnerCloudFetch("/api/ncs-core-cloud/v1/admin/accounts-v69",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({accountId:account.id,blocked:account.is_blocked!==true})});
      const result=await response.json();if(!response.ok||!result.ok)throw new Error(result.error||"Account could not be updated.");



      setNotice(

        account.is_blocked

          ? "Customer credit account unblocked."

          : "Customer credit account blocked.",

      );

      window.setTimeout(() => setNotice(""), 3000);

      await loadData(true);

    } catch (error) {

      console.error(error);

      setNotice(

        error instanceof Error ? error.message : "Unable to update account.",

      );

      window.setTimeout(() => setNotice(""), 3000);

    }

  }



  async function sendWhatsAppReminder(account: CreditAccount) {

    if (whatsAppSendingAccountId !== null) return;



    const digits = (account.customer_phone || "").replace(/\D/g, "");

    const recipientPhone =

      digits.length === 10 ? `91${digits}` : digits;

    const balance = Math.max(0, toNumber(account.current_balance));



    if (

      recipientPhone.length < 10 ||

      recipientPhone.length > 15

    ) {

      setNotice("Customer phone number is missing or invalid.");

      window.setTimeout(() => setNotice(""), 3500);

      return;

    }



    if (balance <= 0) {

      setNotice("This customer does not have a pending due.");

      window.setTimeout(() => setNotice(""), 3000);

      return;

    }



    setWhatsAppSendingAccountId(account.id);

    setNotice("");



    try {

      const response = await fetch(

        "/api/whatsapp/customer-message",

        {

          method: "POST",

          headers: {

            "Content-Type": "application/json",

          },

          body: JSON.stringify({

            type: "DUE_REMINDER",

            to: recipientPhone,

            customerName:

              account.customer_name || "Customer",

            currentDue: balance,

          }),

        },

      );



      const result = (await response.json()) as {

        success?: boolean;

        directWhatsAppSent?: boolean;

        error?: string;

        metaErrorMessage?: string | null;

        metaErrorDetails?: string | null;

      };



      if (

        !response.ok ||

        result.success !== true ||

        result.directWhatsAppSent !== true

      ) {

        throw new Error(

          result.error ||

            result.metaErrorDetails ||

            result.metaErrorMessage ||

            "WhatsApp due reminder could not be sent.",

        );

      }



      const sentAt = new Date().toISOString();

      const reminderMessage = [

        `Pending due: ${formatCurrency(balance)}`,

        account.next_due_date

          ? `Due date: ${formatDate(account.next_due_date)}`

          : "",

        "Template: ncs_payment_reminder_v2",

      ]

        .filter(Boolean)

        .join(" • ");



      const logResponse=await ncsOwnerCloudFetch("/api/ncs-core-cloud/v1/admin/accounts-v69",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({operation:"reminderLog",accountId:account.id,requestId:crypto.randomUUID(),balance:balance.toFixed(2),message:reminderMessage})});
      const logError=logResponse.ok?null:{message:"Reminder log was not saved"};
      if (logError) {

        console.info(

          "WhatsApp reminder sent, but reminder log was not saved:",

          logError.message,

        );

      }



      setNotice(

        `Telugu WhatsApp due reminder sent directly to ${

          account.customer_name || "customer"

        }.`,

      );

      window.setTimeout(() => setNotice(""), 4000);

      await loadData(true);

    } catch (error) {

      console.error(

        "Unable to send WhatsApp due reminder:",

        error,

      );

      setNotice(

        error instanceof Error

          ? error.message

          : "Unable to send WhatsApp due reminder.",

      );

      window.setTimeout(() => setNotice(""), 5000);

    } finally {

      setWhatsAppSendingAccountId(null);

    }

  }



  return (

    <main className="customerDuesPage">

      <p><a href="/admin/sales-history">Open recovered Sales History for new Supabase bill amounts →</a></p>

      <section className="pageHeader">

        <div>

          <span>NEW CITY STYLE • CUSTOMER ACCOUNTS</span>

          <h1>Customer Credit & Due</h1>

          <p>

            Track customer balances, receive payments and send WhatsApp

            reminders.

          </p>

        </div>



        <button

          type="button"

          onClick={() => loadData(true)}

          disabled={refreshing}

        >

          {refreshing ? "Refreshing..." : "↻ Refresh"}

        </button>

      </section>



      {notice && <div className="notice">{notice}</div>}

      {errorMessage && <div className="error">{errorMessage}</div>}





      {snapshotLoadedV66 && (<section className="statsGrid">

        <article>

          <span>Unique Customers</span>

          <strong>{groupedAccounts.length}</strong>

        </article>



        <article>

          <span>Total Credit Given</span>

          <strong>{formatCurrency(statistics.totalCreditGiven)}</strong>

        </article>



        <article>

          <span>Total Credit Paid</span>

          <strong>{formatCurrency(statistics.totalCreditPaid)}</strong>

        </article>



        <article style={{gridColumn:"span 2",background:"linear-gradient(115deg,#061d4e,#164584)",color:"#fff",border:"2px solid #cba94e"}}>
          <span style={{color:"#f7d97d",fontWeight:900}}>CURRENT CUSTOMER DUES</span>
          <strong style={{fontSize:"clamp(26px,3vw,38px)",color:"#fff"}}>{formatCurrency(statistics.totalBalance)}</strong>
          <small style={{display:"block",opacity:.8,marginTop:6}}>
            Confirmed Billing opening + new payments
          </small>
          <small style={{display:"block",opacity:.8}}>{ncsV270CachedRef.current ? "Offline snapshot — not live" : "Live Supabase V69 balance"}</small>
        </article>

        <article>

          <span>Overdue Accounts</span>

          <strong>{statistics.overdue}</strong>

        </article>



        <article>

          <span>Blocked Accounts</span>

          <strong>{statistics.blocked}</strong>

        </article>

      </section>)}



      <section className="panel">

        <div className="toolbar">

          <div className="searchBox">

            <span>⌕</span>

            <input

              value={searchQuery}

              onChange={(event) => setSearchQuery(event.target.value)}

              placeholder="Search customer name, phone, email or address..."

            />

          </div>



          <select

            value={filter}

            onChange={(event) =>

              setFilter(event.target.value as AccountFilter)

            }

          >

            <option value="all">All Accounts</option>

            <option value="due">Has Due</option>

            <option value="overdue">Overdue</option>

            <option value="blocked">Blocked</option>

            <option value="clear">No Due</option>

          </select>

        </div>



        {loading ? (

          <div className="loadingState">

            <div className="spinner" />

            <h2>Loading customer dues...</h2>

          </div>

        ) : filteredAccounts.length === 0 ? (

          <div className="emptyState">

            <h2>{errorMessage ? "Saved customer records unavailable" : "No matching saved credit accounts"}</h2>

            <p>Credit sales from POS will appear here.</p>

          </div>

        ) : (

          <div className="accountList">

            {groupedAccounts.map((group) => (
              <section key={group.key} className="ncsDueCustomerGroup" style={{border:"1px solid #d5deee", borderRadius:16, padding:12, background:"#fff"}}>
                <header style={{display:"flex", justifyContent:"space-between", gap:12, alignItems:"center", marginBottom:12, flexWrap:"wrap"}}>
                  <div style={{minWidth:200}}>
                    <strong style={{fontSize:21,color:"#09285c"}}>{group.label}</strong>
                    <div style={{fontSize:13,opacity:0.75,marginTop:4}}>{group.phone || "Phone not available"}</div>
                    <div style={{fontSize:12,marginTop:6,color:"#234b82",fontWeight:700}}>
                      {group.accounts.length} credit {group.accounts.length === 1 ? "entry" : "entries"} · One customer ledger
                    </div>
                  </div>
                  <div style={{textAlign:"right",padding:"10px 14px",borderRadius:12,background:"#fff4f2"}}>
                    <small style={{display:"block",opacity:0.75}}>COMBINED CUSTOMER DUE</small>
                    <strong style={{color:"#b42318",fontSize:26}}>{formatCurrency(group.total)}</strong>
                    <small style={{display:"block",opacity:0.7}}>Reconciliation pending</small>
                  </div>
                </header>
                <details className="ncsCustomerLedgerDetails" style={{border:"1px solid #dce6ef",borderRadius:13,padding:10,background:"#f8fafc"}}>
                  <summary style={{cursor:"pointer",fontWeight:800,color:"#0A2E73",padding:"8px 4px",listStyle:"none",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <span>VIEW COMPLETE LEDGER</span><span>{group.accounts.length} credit {group.accounts.length === 1 ? "entry" : "entries"} &#9662;</span>
                  </summary>
                <div style={{display:"grid",gap:10,marginTop:10}}>
                {group.accounts.map((account) => {

              const balance = toNumber(account.current_balance);

              const creditLimit = toNumber(account.credit_limit);

              const overdue = isOverdue(account);



              return (

                <article className="accountCard" key={account.id}>

                  <header>

                    <div className="avatar">

                      {(account.customer_name || "C")

                        .trim()

                        .charAt(0)

                        .toUpperCase()}

                    </div>



                    <div className="customerTitle">

                      <h2>{account.customer_name || "Unnamed Customer"}</h2>

                      <p>

                        {account.customer_phone || "No phone"}

                        {account.customer_email

                          ? ` • ${account.customer_email}`

                          : ""}

                      </p>

                    </div>



                    <div className="badges">

                      {overdue && <span className="overdueBadge">Overdue</span>}

                      {account.is_blocked && (

                        <span className="blockedBadge">Blocked</span>

                      )}

                      {!account.is_active && (

                        <span className="inactiveBadge">Inactive</span>

                      )}

                    </div>

                  </header>



                  <div className="accountMeta">

                    <div>

                      <span>Credit Limit</span>

                      <strong>{formatCurrency(creditLimit)}</strong>

                    </div>



                    <div>

                      <span>Total Given</span>

                      <strong>

                        {formatCurrency(toNumber(account.total_credit_given))}

                      </strong>

                    </div>



                    <div>

                      <span>Total Paid</span>

                      <strong>

                        {formatCurrency(toNumber(account.total_credit_paid))}

                      </strong>

                    </div>



                    <div>

                      <span>Current Due</span>

                      <strong className={balance > 0 ? "dueText" : ""}>

                        {formatCurrency(balance)}

                      </strong>

                    </div>



                    <div>

                      <span>Next Due Date</span>

                      <strong>{formatDate(account.next_due_date)}</strong>

                    </div>



                    <div>

                      <span>Last Payment</span>

                      <strong>{formatDate(account.last_payment_date)}</strong>

                    </div>

                  </div>



                  {creditLimit > 0 && (

                    <div className="creditProgress">

                      <div>

                        <span>

                          Credit used:{" "}

                          {Math.min(

                            100,

                            Math.round((balance / creditLimit) * 100),

                          )}

                          %

                        </span>

                        <strong>

                          {formatCurrency(balance)} /{" "}

                          {formatCurrency(creditLimit)}

                        </strong>

                      </div>



                      <div className="track">

                        <span

                          style={{

                            width: `${Math.min(

                              100,

                              Math.max(0, (balance / creditLimit) * 100),

                            )}%`,

                          }}

                        />

                      </div>

                    </div>

                  )}



                  <footer>

                    <button

                      type="button"

                      onClick={() => setSelectedAccount(account)}

                    >

                      View History

                    </button>



                    {balance > 0 && (

                      <>

                        <button

                          type="button"

                          onClick={() =>

                            void sendWhatsAppReminder(account)

                          }

                          disabled={

                            whatsAppSendingAccountId !== null

                          }

                        >

                          {whatsAppSendingAccountId === account.id

                            ? "Sending..."

                            : "Send Reminder"}

                        </button>



                        <button

                          type="button"

                          className="payButton"

                          onClick={() => openPaymentModal(account)}

                        >

                          Record Payment

                        </button>

                      </>

                    )}



                    <button

                      type="button"

                      onClick={() => toggleBlocked(account)}

                    >

                      {account.is_blocked ? "Unblock Credit" : "Block Credit"}

                    </button>

                  </footer>

                </article>

              );

                })}
                </div>
                </details>
              </section>
            ))}

          </div>

        )}

      </section>



      {selectedAccount && !showPaymentModal && (

        <div className="modalOverlay">

          <section className="historyModal">

            <button

              type="button"

              className="closeButton"

              onClick={() => setSelectedAccount(null)}

            >

              ✕

            </button>



            <span>CUSTOMER CREDIT HISTORY</span>

            <h2>{selectedAccount.customer_name || "Customer"}</h2>

            <p>

              Current due:{" "}

              <strong>

                {formatCurrency(toNumber(selectedAccount.current_balance))}

              </strong>

            </p>



            <div className="historyList">

              {selectedTransactions.length === 0 ? (

                <div className="historyEmpty">No transactions found.</div>

              ) : (

                selectedTransactions.map((transaction) => {

                  const isPayment =

                    normalize(transaction.transaction_type) === "payment" ||

                    toNumber(transaction.amount_change) < 0;



                  return (

                    <article key={transaction.id}>

                      <div>

                        <strong>

                          {transaction.description ||

                            (isPayment ? "Payment Received" : "Credit Sale")}

                        </strong>

                        <span>

                          {formatDate(transaction.created_at)}

                          {transaction.payment_method

                            ? ` • ${transaction.payment_method}`

                            : ""}

                        </span>

                        {transaction.reference_number && (

                          <span>

                            Ref: {transaction.reference_number}

                          </span>

                        )}

                      </div>



                      <div>

                        <strong

                          className={isPayment ? "paymentText" : "creditText"}

                        >

                          {isPayment ? "− " : "+ "}

                          {formatCurrency(

                            Math.abs(toNumber(transaction.amount_change)),

                          )}

                        </strong>

                        <span>

                          Balance:{" "}

                          {formatCurrency(toNumber(transaction.balance_after))}

                        </span>

                      </div>

                    </article>

                  );

                })

              )}

            </div>



            {selectedReminders.length > 0 && (

              <div className="reminderHistory">

                <h3>Reminder History</h3>

                {selectedReminders.slice(0, 5).map((log) => (

                  <p key={log.id}>

                    <strong>{log.reminder_type || "Reminder"}</strong>

                    <span>

                      {formatDate(log.sent_at || log.created_at)} •{" "}

                      {log.reminder_status || "Recorded"}

                    </span>

                  </p>

                ))}

              </div>

            )}



            {toNumber(selectedAccount.current_balance) > 0 && (

              <div className="modalActions">

                <button

                  type="button"

                  onClick={() =>

                    void sendWhatsAppReminder(selectedAccount)

                  }

                  disabled={

                    whatsAppSendingAccountId !== null

                  }

                >

                  {whatsAppSendingAccountId === selectedAccount.id

                    ? "Sending..."

                    : "Send Send Reminder"}

                </button>



                <button

                  type="button"

                  onClick={() => openPaymentModal(selectedAccount)}

                >

                  Record Payment

                </button>

              </div>

            )}

          </section>

        </div>

      )}



      {showPaymentModal && selectedAccount && (

        <div className="modalOverlay">

          <section className="paymentModal">

            <button

              type="button"

              className="closeButton"

              onClick={() => {

                setShowPaymentModal(false);

                setSelectedAccount(null);

              }}

            >

              ✕

            </button>



            <span>RECEIVE CUSTOMER PAYMENT</span>

            <h2>{selectedAccount.customer_name || "Customer"}</h2>

            <p>

              Current due:{" "}

              <strong>

                {formatCurrency(toNumber(selectedAccount.current_balance))}

              </strong>

            </p>



            <div className="paymentQuickRow">

              <span>Payment Amount</span>

              <button

                type="button"

                onClick={() =>

                  setPaymentAmount(

                    toNumber(selectedAccount.current_balance),

                  )

                }

              >

                Fill Full Due

              </button>

            </div>



            <div className="paymentSafetyNote">

              Enter only the amount actually received now. Blank or ₹0 will never settle

              this customer due. Use “Fill Full Due” only when the full balance was really paid.

            </div>



            <label>

              <span>Amount Actually Received</span>

              <input

                type="number"

                min="0"

                max={toNumber(selectedAccount.current_balance)}

                step="0.01"

                inputMode="decimal"

                placeholder="Enter exact amount received"

                value={paymentAmount > 0 ? paymentAmount : ""}

                onChange={(event) => {

                  const rawValue = event.target.value;

                  if (rawValue.trim() === "") {

                    setPaymentAmount(0);

                    return;

                  }

                  setPaymentAmount(Math.max(0, toNumber(rawValue)));

                }}

              />

            </label>



            <label>

              <span>Payment Method</span>

              <select

                value={paymentMethod}

                onChange={(event) => setPaymentMethod(event.target.value)}

              >

                <option value="cash">Cash</option>

                <option value="upi">UPI</option>

                <option value="card">Card</option>

                <option value="bank" disabled>Bank Transfer — not yet connected to cloud ledger</option>

                <option value="other" disabled>Other — not yet connected to cloud ledger</option>

              </select>

            </label>



            <label>

              <span>Reference Number</span>

              <input

                value={referenceNumber}

                onChange={(event) => setReferenceNumber(event.target.value)}

                placeholder="Optional payment reference"

              />

            </label>



            <label>

              <span>Notes</span>

              <textarea

                value={paymentNotes}

                onChange={(event) => setPaymentNotes(event.target.value)}

                placeholder="Optional payment notes"

              />

            </label>



            <div className="paymentPreview">

              <span>Remaining Due After Payment</span>

              <strong>

                {formatCurrency(

                  Math.max(

                    0,

                    toNumber(selectedAccount.current_balance) -

                      Math.min(

                        Math.max(0, paymentAmount),

                        toNumber(selectedAccount.current_balance),

                      ),

                  ),

                )}

              </strong>

            </div>



            <button

              type="button"

              onClick={savePayment}

              disabled={

                savingPayment ||

                paymentAmount <= 0 ||

                paymentAmount >

                  toNumber(selectedAccount.current_balance)

              }

            >

              {savingPayment ? "Saving..." : "Save Payment"}

            </button>

          </section>

        </div>

      )}



      <style jsx global>{`

        * {

          box-sizing: border-box;

        }



        .customerDuesPage {

          min-height: 100vh;

          padding: 26px;

          background:

            radial-gradient(

              circle at 10% 0%,

              rgba(212, 175, 55, 0.12),

              transparent 26%

            ),

            ${IVORY};

          color: #2c2c2c;

          font-family: Poppins, Inter, Arial, sans-serif;

        }



        .pageHeader {

          display: flex;

          align-items: flex-end;

          justify-content: space-between;

          gap: 20px;

          margin-bottom: 20px;

          padding: 22px 24px;

          border: 1px solid rgba(212, 175, 55, 0.35);

          border-radius: 22px;

          background:

            radial-gradient(

              circle at 88% 0%,

              rgba(212, 175, 55, 0.23),

              transparent 32%

            ),

            linear-gradient(135deg, ${DEEP_BLUE}, ${ROYAL_BLUE});

          color: white;

          box-shadow: 0 18px 45px rgba(3, 21, 63, 0.18);

        }



        .pageHeader > div > span {

          color: ${GOLD};

          font-size: 10px;

          font-weight: 900;

          letter-spacing: 1.5px;

        }



        .pageHeader h1 {

          margin: 5px 0 0;

          font-size: 32px;

          font-weight: 950;

        }



        .pageHeader p {

          margin: 6px 0 0;

          color: rgba(255, 255, 255, 0.7);

          font-size: 12px;

        }



        .pageHeader button {

          min-height: 44px;

          padding: 0 15px;

          border: 1px solid ${GOLD};

          border-radius: 12px;

          background: ${GOLD};

          color: ${ROYAL_BLUE};

          font-weight: 900;

          cursor: pointer;

        }



        .notice,

        .error {

          margin-bottom: 14px;

          padding: 13px 15px;

          border-radius: 12px;

          font-size: 13px;

          font-weight: 750;

        }



        .notice {

          border: 1px solid #a6f4c5;

          background: #ecfdf3;

          color: #067647;

        }



        .error {

          border: 1px solid #fecdca;

          background: #fef3f2;

          color: #b42318;

        }



        .statsGrid {

          display: grid;

          grid-template-columns: repeat(6, minmax(0, 1fr));

          gap: 12px;

          margin-bottom: 16px;

        }



        .statsGrid article {

          position: relative;

          isolation: isolate;

          min-height: 108px;

          overflow: hidden;

          padding: 18px;

          border: 1px solid rgba(212, 175, 55, 0.2);

          border-radius: 18px;

          background: linear-gradient(

            135deg,

            rgba(10, 46, 115, 0.99),

            rgba(3, 21, 63, 0.98)

          );

          box-shadow:

            0 12px 28px rgba(3, 21, 63, 0.16),

            inset 0 1px 0 rgba(255, 255, 255, 0.06);

          transition:

            transform 0.22s ease,

            box-shadow 0.22s ease,

            border-color 0.22s ease;

          animation: customerDueStatRise 0.45s ease both;

        }



        .statsGrid article:nth-child(1) {

          animation-delay: 0.04s;

        }



        .statsGrid article:nth-child(2) {

          animation-delay: 0.09s;

          background: linear-gradient(

            135deg,

            rgba(10, 46, 115, 0.99),

            rgba(18, 44, 101, 0.98),

            rgba(103, 79, 16, 0.9)

          );

        }



        .statsGrid article:nth-child(3) {

          animation-delay: 0.14s;

        }



        .statsGrid article:nth-child(4) {

          animation-delay: 0.19s;

          background: linear-gradient(

            135deg,

            rgba(8, 37, 98, 0.99),

            rgba(3, 21, 63, 0.98),

            rgba(95, 72, 13, 0.9)

          );

        }



        .statsGrid article:nth-child(5) {

          animation-delay: 0.24s;

        }



        .statsGrid article:nth-child(6) {

          animation-delay: 0.29s;

          background: linear-gradient(

            135deg,

            rgba(5, 25, 74, 0.99),

            rgba(8, 37, 96, 0.98)

          );

        }



        .statsGrid article::before {

          content: "";

          position: absolute;

          z-index: -1;

          top: -42%;

          right: -18%;

          width: 126px;

          height: 126px;

          border-radius: 50%;

          background: radial-gradient(

            circle,

            rgba(212, 175, 55, 0.34),

            rgba(212, 175, 55, 0)

          );

          transition: transform 0.28s ease;

        }



        .statsGrid article::after {

          content: "";

          position: absolute;

          top: -145%;

          left: -36%;

          width: 42%;

          height: 370%;

          transform: rotate(22deg);

          background: linear-gradient(

            90deg,

            transparent,

            rgba(255, 255, 255, 0.14),

            transparent

          );

          animation: customerDueStatShine 5.2s ease-in-out infinite;

          pointer-events: none;

        }



        .statsGrid article:nth-child(2)::after {

          animation-delay: 0.7s;

        }



        .statsGrid article:nth-child(3)::after {

          animation-delay: 1.4s;

        }



        .statsGrid article:nth-child(4)::after {

          animation-delay: 2.1s;

        }



        .statsGrid article:nth-child(5)::after {

          animation-delay: 2.8s;

        }



        .statsGrid article:nth-child(6)::after {

          animation-delay: 3.5s;

        }



        .statsGrid article:hover {

          transform: translateY(-2px) scale(1.004);

          border-color: rgba(212, 175, 55, 0.42);

          box-shadow:

            0 16px 32px rgba(3, 21, 63, 0.22),

            0 0 0 1px rgba(212, 175, 55, 0.1);

        }



        .statsGrid article:hover::before {

          transform: scale(1.08);

        }



        .statsGrid span {

          position: relative;

          z-index: 2;

          display: block;

          color: rgba(212, 175, 55, 0.94);

          font-size: 9px;

          font-weight: 900;

          letter-spacing: 0.55px;

          text-transform: uppercase;

        }



        .statsGrid strong {

          position: relative;

          z-index: 2;

          display: block;

          margin-top: 9px;

          color: #ffffff;

          font-size: 22px;

          font-weight: 950;

          letter-spacing: -0.45px;

          text-shadow: 0 2px 10px rgba(0, 0, 0, 0.12);

        }



        .statsGrid article:nth-child(2) strong,

        .statsGrid article:nth-child(4) strong {

          color: #f6d676;

        }



        .panel {

          overflow: hidden;

          border: 1px solid rgba(10, 46, 115, 0.1);

          border-radius: 20px;

          background: white;

          box-shadow: 0 12px 32px rgba(10, 46, 115, 0.07);

        }



        .toolbar {

          display: grid;

          grid-template-columns: minmax(0, 1fr) 210px;

          gap: 10px;

          padding: 16px;

          border-bottom: 1px solid #edf0f4;

        }



        .searchBox {

          display: flex;

          align-items: center;

          min-height: 46px;

          padding: 0 12px;

          border: 1px solid #dfe4eb;

          border-radius: 11px;

          background: #fbfcfe;

        }



        .searchBox span {

          margin-right: 8px;

          color: ${ROYAL_BLUE};

          font-size: 21px;

        }



        .searchBox input,

        .toolbar select,

        .paymentModal input,

        .paymentModal select,

        .paymentModal textarea {

          width: 100%;

          min-height: 43px;

          padding: 0 10px;

          border: 1px solid #dfe4eb;

          border-radius: 10px;

          outline: none;

          background: white;

          font: inherit;

          font-size: 11px;

          font-weight: 700;

        }



        .searchBox input {

          min-height: auto;

          padding: 0;

          border: 0;

          background: transparent;

        }



        .accountList {

          display: grid;

          gap: 13px;

          padding: 15px;

          background: #f8fafc;

        }



        .accountCard {

          padding: 17px;

          border: 1px solid rgba(10, 46, 115, 0.12);

          border-radius: 17px;

          background:

            linear-gradient(

              180deg,

              rgba(255, 255, 255, 1),

              rgba(248, 250, 253, 0.98)

            );

          box-shadow: 0 8px 22px rgba(3, 21, 63, 0.06);

          transition:

            transform 0.2s ease,

            box-shadow 0.2s ease,

            border-color 0.2s ease;

        }



        .accountCard:hover {

          transform: translateY(-2px);

          border-color: rgba(212, 175, 55, 0.4);

          box-shadow: 0 14px 30px rgba(3, 21, 63, 0.1);

        }



        .accountCard header {

          display: flex;

          align-items: center;

          gap: 12px;

        }



        .avatar {

          width: 48px;

          height: 48px;

          display: flex;

          align-items: center;

          justify-content: center;

          flex-shrink: 0;

          border-radius: 14px;

          background: linear-gradient(135deg, ${ROYAL_BLUE}, #164ca8);

          color: ${GOLD};

          font-size: 16px;

          font-weight: 950;

        }



        .customerTitle {

          min-width: 0;

          flex: 1;

        }



        .customerTitle h2 {

          margin: 0;

          color: ${DEEP_BLUE};

          font-size: 17px;

        }



        .customerTitle p {

          margin: 5px 0 0;

          overflow: hidden;

          color: #8a93a0;

          font-size: 10px;

          text-overflow: ellipsis;

          white-space: nowrap;

        }



        .badges {

          display: flex;

          flex-wrap: wrap;

          justify-content: flex-end;

          gap: 6px;

        }



        .overdueBadge,

        .blockedBadge,

        .inactiveBadge {

          padding: 6px 8px;

          border-radius: 999px;

          font-size: 9px;

          font-weight: 850;

        }



        .overdueBadge {

          background: #fff4e8;

          color: #b54708;

        }



        .blockedBadge {

          background: #fef3f2;

          color: #b42318;

        }



        .inactiveBadge {

          background: #f2f4f7;

          color: #667085;

        }



        .accountMeta {

          display: grid;

          grid-template-columns: repeat(6, minmax(0, 1fr));

          gap: 9px;

          margin-top: 14px;

        }



        .accountMeta > div {

          padding: 10px;

          border-radius: 10px;

          background: #f8fafc;

        }



        .accountMeta span,

        .accountMeta strong {

          display: block;

        }



        .accountMeta span {

          color: #98a2b3;

          font-size: 8px;

          font-weight: 800;

          text-transform: uppercase;

        }



        .accountMeta strong {

          margin-top: 4px;

          color: #344054;

          font-size: 10px;

        }



        .dueText {

          color: #b42318 !important;

        }



        .creditProgress {

          margin-top: 12px;

          padding: 10px;

          border-radius: 10px;

          background: #fffdf5;

        }



        .creditProgress > div:first-child {

          display: flex;

          justify-content: space-between;

          gap: 10px;

          color: #667085;

          font-size: 9px;

          font-weight: 800;

        }



        .track {

          height: 8px;

          margin-top: 8px;

          overflow: hidden;

          border-radius: 999px;

          background: #e4e7ec;

        }



        .track span {

          display: block;

          height: 100%;

          border-radius: inherit;

          background: linear-gradient(90deg, ${GOLD}, #ef7d3c);

        }



        .accountCard footer {

          display: flex;

          justify-content: flex-end;

          flex-wrap: wrap;

          gap: 8px;

          margin-top: 13px;

        }



        .accountCard footer button,

        .modalActions button,

        .paymentModal > button:last-child {

          min-height: 39px;

          padding: 0 13px;

          border: 1px solid rgba(10, 46, 115, 0.16);

          border-radius: 10px;

          background: linear-gradient(180deg, #ffffff, #f5f7fb);

          color: ${ROYAL_BLUE};

          font-size: 9px;

          font-weight: 900;

          cursor: pointer;

          transition:

            transform 0.18s ease,

            box-shadow 0.18s ease,

            border-color 0.18s ease,

            filter 0.18s ease;

        }



        .accountCard footer button:hover:not(:disabled),

        .modalActions button:hover:not(:disabled),

        .paymentModal > button:last-child:hover:not(:disabled) {

          transform: translateY(-1px);

          border-color: rgba(212, 175, 55, 0.58);

          box-shadow: 0 8px 18px rgba(3, 21, 63, 0.1);

        }



        .accountCard footer button:nth-child(2),

        .modalActions button:first-child {

          border-color: rgba(31, 157, 85, 0.35);

          background: linear-gradient(135deg, #1f9d55, #167a42);

          color: #ffffff;

        }



        .accountCard footer .payButton,

        .modalActions button:last-child,

        .paymentModal > button:last-child {

          border-color: rgba(212, 175, 55, 0.82);

          background: linear-gradient(135deg, ${DEEP_BLUE}, ${ROYAL_BLUE});

          color: #ffffff;

          box-shadow: 0 10px 22px rgba(3, 21, 63, 0.15);

        }



        .loadingState,

        .emptyState {

          min-height: 360px;

          display: flex;

          flex-direction: column;

          align-items: center;

          justify-content: center;

          padding: 30px;

          text-align: center;

        }



        .spinner {

          width: 43px;

          height: 43px;

          border: 4px solid #e6eaf0;

          border-top-color: ${ROYAL_BLUE};

          border-radius: 50%;

          animation: spin 0.8s linear infinite;

        }



        .loadingState h2,

        .emptyState h2 {

          margin: 14px 0 0;

          color: ${ROYAL_BLUE};

          font-size: 19px;

        }



        .modalOverlay {

          position: fixed;

          z-index: 1000;

          inset: 0;

          display: flex;

          align-items: center;

          justify-content: center;

          padding: 20px;

          background: rgba(3, 21, 63, 0.68);

        }



        .historyModal,

        .paymentModal {

          position: relative;

          width: min(760px, 100%);

          max-height: 90vh;

          overflow-y: auto;

          padding: 24px;

          border: 1px solid rgba(212, 175, 55, 0.4);

          border-radius: 20px;

          background: white;

          box-shadow: 0 28px 70px rgba(3, 21, 63, 0.28);

        }



        .paymentModal {

          width: min(460px, 100%);

        }



        .historyModal > span,

        .paymentModal > span {

          color: ${GOLD};

          font-size: 10px;

          font-weight: 900;

          letter-spacing: 1px;

        }



        .historyModal h2,

        .paymentModal h2 {

          margin: 7px 0 0;

          color: ${ROYAL_BLUE};

        }



        .historyModal > p,

        .paymentModal > p {

          color: #667085;

          font-size: 12px;

        }



        .closeButton {

          position: absolute;

          z-index: 5;

          top: 12px;

          right: 12px;

          width: 38px;

          height: 38px;

          display: inline-flex;

          align-items: center;

          justify-content: center;

          padding: 0;

          border: 1px solid rgba(10, 46, 115, 0.28);

          border-radius: 10px;

          background: #ffffff;

          color: ${ROYAL_BLUE};

          font-family: Arial, Helvetica, sans-serif;

          font-size: 22px;

          font-weight: 900;

          line-height: 1;

          cursor: pointer;

          box-shadow: 0 6px 16px rgba(3, 21, 63, 0.12);

          transition:

            transform 0.18s ease,

            background 0.18s ease,

            color 0.18s ease,

            border-color 0.18s ease;

        }



        .closeButton:hover {

          transform: scale(1.04);

          border-color: ${GOLD};

          background: ${ROYAL_BLUE};

          color: #ffffff;

        }



        .historyList {

          display: grid;

          gap: 8px;

          margin-top: 16px;

        }



        .historyList article {

          display: flex;

          justify-content: space-between;

          gap: 12px;

          padding: 11px;

          border: 1px solid #e4e7ec;

          border-radius: 10px;

        }



        .historyList strong,

        .historyList span {

          display: block;

        }



        .historyList strong {

          color: ${ROYAL_BLUE};

          font-size: 10px;

        }



        .historyList span {

          margin-top: 3px;

          color: #8a93a0;

          font-size: 8px;

        }



        .paymentText {

          color: #067647 !important;

        }



        .creditText {

          color: #b42318 !important;

        }



        .historyEmpty {

          padding: 25px;

          border-radius: 10px;

          background: #f8fafc;

          color: #667085;

          text-align: center;

          font-size: 11px;

        }



        .reminderHistory {

          margin-top: 17px;

          padding-top: 14px;

          border-top: 1px solid #e4e7ec;

        }



        .reminderHistory h3 {

          color: ${ROYAL_BLUE};

          font-size: 13px;

        }



        .reminderHistory p {

          margin: 8px 0 0;

          padding: 9px;

          border-radius: 9px;

          background: #f8fafc;

        }



        .reminderHistory strong,

        .reminderHistory span {

          display: block;

        }



        .reminderHistory strong {

          font-size: 9px;

        }



        .reminderHistory span {

          margin-top: 3px;

          color: #8a93a0;

          font-size: 8px;

        }



        .modalActions {

          display: flex;

          justify-content: flex-end;

          gap: 8px;

          margin-top: 16px;

        }



        .paymentQuickRow {

          display: flex;

          align-items: center;

          justify-content: space-between;

          gap: 10px;

          margin-top: 14px;

        }



        .paymentQuickRow > span {

          color: #667085;

          font-size: 10px;

          font-weight: 800;

        }



        .paymentQuickRow button {

          min-height: 33px;

          padding: 0 10px;

          border: 1px solid rgba(212, 175, 55, 0.75);

          border-radius: 9px;

          background: linear-gradient(135deg, ${GOLD}, #f0d267);

          color: ${DEEP_BLUE};

          font: inherit;

          font-size: 8px;

          font-weight: 900;

          cursor: pointer;

        }



        .paymentSafetyNote {
          margin: 10px 0 14px;
          padding: 11px 12px;
          border: 1px solid rgba(212, 175, 55, 0.35);
          border-radius: 12px;
          background: rgba(212, 175, 55, 0.08);
          color: #4f3f08;
          font-size: 13px;
          font-weight: 700;
          line-height: 1.45;
        }

        .paymentPreview {

          display: flex;

          align-items: center;

          justify-content: space-between;

          gap: 12px;

          margin-top: 14px;

          padding: 12px;

          border: 1px solid rgba(10, 46, 115, 0.12);

          border-radius: 11px;

          background: #f7f9fc;

        }



        .paymentPreview span {

          color: #667085;

          font-size: 9px;

          font-weight: 800;

        }



        .paymentPreview strong {

          color: ${ROYAL_BLUE};

          font-size: 14px;

          font-weight: 950;

        }



        .paymentModal label {

          display: grid;

          gap: 6px;

          margin-top: 13px;

        }



        .paymentModal label span {

          color: #667085;

          font-size: 10px;

          font-weight: 800;

        }



        .paymentModal textarea {

          min-height: 86px;

          padding-top: 10px;

          resize: vertical;

        }



        .paymentModal > button:last-child {

          width: 100%;

          margin-top: 15px;

          border-color: ${GOLD};

          background: ${ROYAL_BLUE};

          color: white;

        }



        button:disabled {

          cursor: not-allowed;

          opacity: 0.55;

        }



        @keyframes spin {

          to {

            transform: rotate(360deg);

          }

        }



        @keyframes customerDueStatRise {

          from {

            opacity: 0;

            transform: translateY(14px) scale(0.985);

          }

          to {

            opacity: 1;

            transform: translateY(0) scale(1);

          }

        }



        @keyframes customerDueStatShine {

          0%,

          62% {

            left: -42%;

            opacity: 0;

          }

          68% {

            opacity: 0.7;

          }

          100% {

            left: 126%;

            opacity: 0;

          }

        }



        @media (max-width: 1200px) {

          .statsGrid {

            grid-template-columns: repeat(3, minmax(0, 1fr));

          }



          .accountMeta {

            grid-template-columns: repeat(3, minmax(0, 1fr));

          }

        }



        @media (max-width: 900px) {

          .customerDuesPage {

            padding: 16px 10px 40px;

          }



          .pageHeader {

            align-items: flex-start;

            flex-direction: column;

          }



          .pageHeader button {

            width: 100%;

          }



          .statsGrid {

            grid-template-columns: repeat(2, minmax(0, 1fr));

          }



          .toolbar {

            grid-template-columns: 1fr;

          }



          .accountMeta {

            grid-template-columns: repeat(2, minmax(0, 1fr));

          }

        }



        @media (max-width: 560px) {

          .accountCard header {

            align-items: flex-start;

            flex-wrap: wrap;

          }



          .badges {

            width: 100%;

            justify-content: flex-start;

          }



          .accountMeta {

            grid-template-columns: 1fr;

          }



          .accountCard footer,

          .modalActions {

            display: grid;

            grid-template-columns: 1fr;

          }



          .historyList article {

            flex-direction: column;

          }

        }

      `}</style>

    </main>

  );

}
