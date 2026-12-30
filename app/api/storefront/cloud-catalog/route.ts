/** Public, read-only storefront catalogue backed by the approved Supabase project. */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SUPABASE_REST_BASE = 'https://uskpoaszucenqxlzgmcy.supabase.co/rest/v1/';
const headers = {
  'Cache-Control': 'public,max-age=0,s-maxage=20,stale-while-revalidate=30',
  'X-Content-Type-Options': 'nosniff',
  'X-NCS-Stock-Verified': 'false',
};
const fail = (status: number, error: string) =>
  Response.json({ ok: false, error }, { status, headers: { 'Cache-Control': 'no-store' } });

type Row = Record<string, unknown>;

function serverKeys(): string[] {
  return [...new Set([
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.SUPABASE_SECRET_KEY,
    process.env.SUPABASE_SERVICE_KEY,
  ].map((value) => (value || '').trim()).filter(Boolean))];
}

async function ncsV72Read(
  table: string,
  params: URLSearchParams,
  timeout = 12000,
): Promise<Row[]> {
  const allowed = new Set([
    'products',
    'product_variants',
    'product_design_units',
    'product_design_unit_variants',
  ]);
  if (!allowed.has(table)) throw new Error('V72_TABLE_NOT_ALLOWED');

  const url = new URL(SUPABASE_REST_BASE + table);
  url.search = params.toString();

  const keys = serverKeys();
  if (!keys.length) throw new Error('SUPABASE_SERVER_KEY_MISSING');

  for (let index = 0; index < keys.length; index += 1) {
    const key = keys[index];
    const requestHeaders: Record<string, string> = {
      apikey: key,
      Accept: 'application/json',
    };
    if (key.startsWith('eyJ')) requestHeaders.Authorization = `Bearer ${key}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: requestHeaders,
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(timeout),
    });

    if (!response.ok) {
      if ([401, 403].includes(response.status) && index + 1 < keys.length) continue;
      throw new Error(`SUPABASE_${table}_READ_HTTP_${response.status}`);
    }

    const result: unknown = await response.json();
    if (!Array.isArray(result) || !result.every(
      (item) => item !== null && typeof item === 'object' && !Array.isArray(item),
    )) {
      throw new Error('SUPABASE_RESPONSE_INVALID');
    }
    return result as Row[];
  }

  throw new Error('SUPABASE_SERVICE_KEYS_REJECTED');
}

const str = (value: unknown) => String(value ?? '');
const selected = [
  'id', 'name', 'description', 'short_description', 'image', 'image_url', 'images',
  'category', 'subcategory', 'brand', 'price', 'mrp', 'online_stock_limit', 'sell_online',
  'is_active', 'gallery_images', 'lifestyle_images', 'colors', 'sizes', 'sku', 'barcode',
  'slug', 'gender', 'age_group', 'material', 'fabric', 'discount_percent', 'is_featured',
  'is_bestseller', 'is_new_arrival', 'tax_percent', 'stock',
].join(',');
const designFields = [
  'id', 'product_id', 'parent_variant_id', 'parent_barcode', 'design_name',
  'image_url', 'status', 'sort_order',
].join(',');
const linkFields = [
  'id', 'product_id', 'design_unit_id', 'variant_id', 'status', 'mrp',
  'online_price', 'online_quantity',
].join(',');
const variantFields = [
  'id', 'product_id', 'variant_name', 'size', 'color', 'barcode', 'sku',
  'selling_price', 'online_price', 'mrp', 'reserved_stock', 'online_stock_limit',
  'sell_online', 'is_active', 'main_image', 'stock',
].join(',');

function visible(row: Row): Row {
  // Stock is deliberately unverified until historical bill reconciliation is complete.
  return {
    ...row,
    image_url: str(row.image_url) || str(row.image) || '',
    __ncs_stock_unverified: true,
    __ncs_v72_read_only_catalog: true,
  };
}

function match(product: Row, category: string, term: string): boolean {
  const cat = str(product.category).trim().toLowerCase();
  const sub = str(product.subcategory).trim().toLowerCase();
  const gender = str(product.gender).trim().toLowerCase();
  const search = [
    str(product.name), str(product.brand), cat, sub, gender, str(product.sku),
  ].join(' ').toLowerCase();
  const norm = (value: string) => value.replace(/[^a-z]+/g, ' ').trim();
  const tokens = (value: string) => new Set(norm(value).split(/\\s+/).filter(Boolean));
  const tags = [...tokens(cat), ...tokens(sub), ...tokens(gender)];
  const male = tags.some((tag) => ['men', 'man', 'mens', 'male', 'gents', 'boys'].includes(tag));
  const female = tags.some((tag) => ['women', 'woman', 'womens', 'female', 'ladies', 'lady', 'girls'].includes(tag));
  const kids = tags.some((tag) => ['kids', 'kid', 'children', 'child', 'baby', 'boys', 'girls'].includes(tag));
  const normalizedCategory = norm(category);

  if (['men', 'man', 'mens', 'menswear'].includes(normalizedCategory)) {
    if (!male || female || kids) return false;
  } else if (['women', 'woman', 'womens', 'womenswear', 'ladies'].includes(normalizedCategory)) {
    if (!female || kids) return false;
  } else if (['kids', 'kid', 'children', 'child'].includes(normalizedCategory)) {
    if (!kids) return false;
  } else if (category && ![cat, sub, gender].some((value) => value.includes(normalizedCategory))) {
    return false;
  }

  const normalizedTerm = term.trim().toLowerCase();
  if (!category && [
    'men', 'man', 'mens', 'menswear', 'women', 'woman', 'womens', 'womenswear',
    'ladies', 'kids', 'kid', 'children', 'child',
  ].includes(normalizedTerm)) {
    return match(product, normalizedTerm, '');
  }
  return !normalizedTerm || search.includes(normalizedTerm);
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const id = query.get('id') || '';
  if (id && !/^[1-9][0-9]{0,15}$/.test(id)) return fail(400, 'INVALID_PRODUCT_ID');

  const rawLimit = Number(query.get('limit') || 180);
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(600, Math.floor(rawLimit))) : 180;
  const rawOffset = Number(query.get('offset') || 0);
  const offset = Number.isSafeInteger(rawOffset) ? Math.max(0, Math.min(10000, rawOffset)) : 0;
  const category = (query.get('category') || '').trim().slice(0, 70);
  const term = (query.get('q') || '').trim().slice(0, 80);

  try {
    if (id) {
      const productQuery = new URLSearchParams({
        select: selected,
        id: 'eq.' + id,
        is_active: 'eq.true',
        sell_online: 'eq.true',
        price: 'gt.0',
        limit: '1',
      });
      const rows = await ncsV72Read('products', productQuery);
      if (rows.length !== 1) return fail(404, 'PRODUCT_NOT_AVAILABLE_ONLINE');

      const variantQuery = new URLSearchParams({
        select: variantFields,
        product_id: 'eq.' + id,
        is_active: 'eq.true',
        order: 'id.asc',
        limit: '160',
      });
      const [variantsRaw, designs, designLinks] = await Promise.all([
        ncsV72Read('product_variants', variantQuery),
        ncsV72Read('product_design_units', new URLSearchParams({
          select: designFields,
          product_id: 'eq.' + id,
          status: 'neq.hidden',
          order: 'sort_order.asc,id.asc',
          limit: '160',
        })),
        ncsV72Read('product_design_unit_variants', new URLSearchParams({
          select: linkFields,
          product_id: 'eq.' + id,
          status: 'neq.hidden',
          order: 'id.asc',
          limit: '600',
        })),
      ]);

      return Response.json({
        ok: true,
        source: 'SUPABASE_CATALOG_SNAPSHOT_V72',
        historicalStockReconciliationPending: true,
        stockVerified: false,
        product: visible(rows[0]),
        variants: variantsRaw.map(visible),
        designs,
        designLinks,
      }, { headers });
    }

    const productQuery = new URLSearchParams({
      select: selected,
      is_active: 'eq.true',
      sell_online: 'eq.true',
      price: 'gt.0',
      order: 'id.desc',
      limit: '1000',
    });
    const all = await ncsV72Read('products', productQuery);
    if (all.length >= 1000) return fail(503, 'CATALOG_PAGINATION_REVIEW_REQUIRED');

    const filtered = all.filter((product) => match(product, category, term));
    const designs = await ncsV72Read('product_design_units', new URLSearchParams({
      select: designFields,
      status: 'neq.hidden',
      order: 'sort_order.asc,id.asc',
      limit: '3000',
    }));
    if (designs.length >= 3000) return fail(503, 'DESIGN_PAGINATION_REVIEW_REQUIRED');

    const links = await ncsV72Read('product_design_unit_variants', new URLSearchParams({
      select: linkFields,
      order: 'id.asc',
      limit: '10000',
    }));
    if (links.length >= 10000) return fail(503, 'DESIGN_LINK_PAGINATION_REVIEW_REQUIRED');

    const liveDesignIds = new Set<string>();
    for (const link of links) {
      if (str(link.status).trim().toLowerCase() === 'available' && Number(link.online_quantity) > 0) {
        liveDesignIds.add(str(link.design_unit_id));
      }
    }

    const byProduct = new Map<string, Row[]>();
    for (const design of designs) {
      const key = str(design.product_id);
      const list = byProduct.get(key) || [];
      list.push(design);
      byProduct.set(key, list);
    }

    const cards: Row[] = [];
    for (const product of filtered) {
      const productId = str(product.id);
      const allUnits = byProduct.get(productId) || [];
      if (!allUnits.length) {
        cards.push({
          ...visible(product),
          catalog_card_id: 'product-' + productId,
          product_url: '/product/' + productId,
        });
        continue;
      }

      const units = allUnits.filter((design) =>
        str(design.status).toLowerCase() === 'available'
        && str(design.image_url).trim().length > 0
        && liveDesignIds.has(str(design.id)),
      );
      for (const design of units) {
        const designId = str(design.id);
        const url = '/product/' + productId + '?design=' + encodeURIComponent(designId);
        cards.push({
          ...visible(product),
          image_url: str(design.image_url),
          image: str(design.image_url),
          design_unit_id: design.id,
          design_name: str(design.design_name),
          catalog_card_id: 'design-' + designId,
          product_url: url,
          design_url: url,
          product_id: product.id,
        });
      }
    }

    const page = cards.slice(offset, offset + limit);
    return Response.json({
      ok: true,
      source: 'SUPABASE_CATALOG_SNAPSHOT_V120',
      dataAsOf: 'SUPABASE_SNAPSHOT',
      historicalStockReconciliationPending: true,
      stockVerified: false,
      products: page,
      hasMore: cards.length > offset + limit,
      nextOffset: cards.length > offset + limit ? offset + limit : null,
      displayMode: 'individual-design-cards',
    }, { headers });
  } catch (error) {
    console.error(
      'NCS_V72_PUBLIC_CATALOG_FAILED',
      error instanceof Error ? error.message : 'UNKNOWN',
    );
    return fail(503, 'SUPABASE_CATALOG_UNAVAILABLE');
  }
}
