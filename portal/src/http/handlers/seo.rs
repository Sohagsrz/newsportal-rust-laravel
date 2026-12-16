use laravel::http::Response;

use crate::models::{Article, Category, PhotoGallery, SiteSetting, Tag, VideoItem};

fn escape_xml(input: &str) -> String {
    input
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
        .replace('\'', "&apos;")
}

pub async fn sitemap() -> laravel::Result<Response> {
    let base_url = laravel::config().app.url.trim_end_matches('/').to_string();

    let categories = Category::query()
        .filter(Category::is_active.eq(true))
        .order_by(Category::sort_order.asc())
        .get()
        .await?;

    let articles = Article::query()
        .filter(Article::status.eq("published"))
        .order_by(Article::published_at.desc())
        .limit(500)
        .get()
        .await?;

    let videos = VideoItem::query()
        .filter(VideoItem::is_active.eq(true))
        .order_by(VideoItem::id.desc())
        .limit(200)
        .get()
        .await?;

    let photos = PhotoGallery::query()
        .filter(PhotoGallery::is_active.eq(true))
        .order_by(PhotoGallery::id.desc())
        .limit(200)
        .get()
        .await?;

    let tags = Tag::query()
        .order_by(Tag::id.desc())
        .limit(200)
        .get()
        .await?;

    let mut xml = String::from(
        r#"<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
"#,
    );

    xml.push_str(&format!(
        "  <url><loc>{}</loc><changefreq>always</changefreq><priority>1.0</priority></url>\n",
        escape_xml(&base_url)
    ));

    for cat in categories {
        xml.push_str(&format!(
            "  <url><loc>{}/category/{}</loc><changefreq>hourly</changefreq><priority>0.8</priority></url>\n",
            escape_xml(&base_url),
            escape_xml(&cat.slug)
        ));
    }

    for article in articles {
        let lastmod = article.updated_at.to_string();
        xml.push_str(&format!(
            "  <url><loc>{}/news/{}</loc><lastmod>{}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>\n",
            escape_xml(&base_url),
            escape_xml(&article.slug),
            escape_xml(&lastmod)
        ));
    }

    xml.push_str(&format!(
        "  <url><loc>{}/videos</loc><changefreq>daily</changefreq><priority>0.8</priority></url>\n",
        escape_xml(&base_url)
    ));
    for video in videos {
        let lastmod = video.updated_at.to_string();
        xml.push_str(&format!(
            "  <url><loc>{}/videos/{}</loc><lastmod>{}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>\n",
            escape_xml(&base_url),
            video.id,
            escape_xml(&lastmod)
        ));
    }

    xml.push_str(&format!(
        "  <url><loc>{}/photos</loc><changefreq>daily</changefreq><priority>0.8</priority></url>\n",
        escape_xml(&base_url)
    ));
    for photo in photos {
        let lastmod = photo.updated_at.to_string();
        xml.push_str(&format!(
            "  <url><loc>{}/photos/{}</loc><lastmod>{}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>\n",
            escape_xml(&base_url),
            photo.id,
            escape_xml(&lastmod)
        ));
    }

    for tag in tags {
        xml.push_str(&format!(
            "  <url><loc>{}/tag/{}</loc><changefreq>daily</changefreq><priority>0.6</priority></url>\n",
            escape_xml(&base_url),
            escape_xml(&tag.slug)
        ));
    }

    xml.push_str("</urlset>\n");

    Ok(Response::new(xml)
        .with_header("content-type", "application/xml; charset=utf-8"))
}

pub async fn rss() -> laravel::Result<Response> {
    let base_url = laravel::config().app.url.trim_end_matches('/').to_string();

    let articles = Article::query()
        .filter(Article::status.eq("published"))
        .with(Article::category)
        .order_by(Article::published_at.desc())
        .order_by(Article::id.desc())
        .limit(30)
        .get()
        .await?;

    let setting_rows = SiteSetting::query().get().await?;
    let mut settings_map = std::collections::HashMap::new();
    for row in setting_rows {
        settings_map.insert(row.key, row.value);
    }
    let site_title_en = settings_map
        .get("site_name_en")
        .filter(|s| !s.is_empty())
        .cloned()
        .unwrap_or_else(|| "Bartayan News".to_string());
    let site_title_bn = settings_map
        .get("site_name_bn")
        .filter(|s| !s.is_empty())
        .cloned()
        .unwrap_or_else(|| "বার্তায়ন নিউজ".to_string());
    let site_desc = settings_map
        .get("site_description_bn")
        .filter(|s| !s.is_empty())
        .or_else(|| settings_map.get("tagline_bn").filter(|s| !s.is_empty()))
        .cloned()
        .unwrap_or_else(|| "সত্য ও ন্যায়ের পথে প্রতিদিন".to_string());

    let mut xml = format!(
        r#"<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>{} ({})</title>
  <link>{}</link>
  <description>{}</description>
  <language>bn</language>
"#,
        escape_xml(&site_title_en),
        escape_xml(&site_title_bn),
        escape_xml(&base_url),
        escape_xml(&site_desc)
    );

    for article in articles {
        let link = format!("{}/news/{}", base_url, article.slug);
        let pub_date = article
            .published_at
            .unwrap_or(article.created_at)
            .to_string();

        xml.push_str(&format!(
            "  <item>\n    <title>{}</title>\n    <link>{}</link>\n    <guid isPermaLink=\"true\">{}</guid>\n    <category>{}</category>\n    <description>{}</description>\n    <pubDate>{}</pubDate>\n  </item>\n",
            escape_xml(&article.title),
            escape_xml(&link),
            escape_xml(&link),
            escape_xml(&article.category.name_bn),
            escape_xml(&article.summary),
            escape_xml(&pub_date)
        ));
    }

    xml.push_str("</channel>\n</rss>\n");

    Ok(Response::new(xml)
        .with_header("content-type", "application/rss+xml; charset=utf-8"))
}

pub async fn robots() -> Response {
    let base_url = laravel::config().app.url.trim_end_matches('/').to_string();
    let body = format!(
        "User-agent: *\nAllow: /\nDisallow: /login\nDisallow: /register\n\nSitemap: {base_url}/sitemap.xml\n"
    );

    Response::new(body).with_header("content-type", "text/plain; charset=utf-8")
}
