const db = require('./server/database');

async function test() {
  try {
    const productId = 14;
    
    console.log("Query 1: products");
    const [products] = await db.query(`
      SELECT 
        p.*, 
        c.name as category_name, 
        c.slug as category_slug,
        b.name as brand_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN brands b ON p.brand_id = b.id
      WHERE p.id = ?
        AND (0 = 1 OR (p.is_active = true AND COALESCE(c.is_active, 1) = 1))
    `, [productId]);
    console.log(products);

    console.log("Query 2: images");
    const [images] = await db.query('SELECT image_path, thumb_path, alt_text, is_main FROM product_images WHERE product_id = ? ORDER BY is_main DESC, id ASC', [productId]);
    
    console.log("Query 3: colors");
    const [colors] = await db.query('SELECT * FROM product_color_options WHERE product_id = ? ORDER BY sort_order ASC, id ASC', [productId]);

    console.log("Query 4: videos");
    const [videos] = await db.query('SELECT video_url FROM product_videos WHERE product_id = ?', [productId]);

    console.log("Done");
  } catch (e) {
    console.error("ERROR:");
    console.error(e);
  } finally {
    process.exit(0);
  }
}

test();