use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;

use crate::http::handlers::{admin, ads, auth, comments, locale, polls, portal, seo};

pub fn normalize_admin_path(raw: Option<&str>) -> String {
    let trimmed = raw.unwrap_or("/admin").trim().trim_end_matches('/');
    if trimmed.is_empty() {
        "/admin".to_string()
    } else if trimmed.starts_with('/') {
        trimmed.to_string()
    } else {
        format!("/{trimmed}")
    }
}

pub fn routes(route: &mut Router, admin_prefix: &str) {
    // Public News Portal
    route.get("/", portal::home);
    route.get("/news/{article}", portal::show_article);
    route.get("/category/{category}", portal::show_category);
    route.get("/tag/{tag}", portal::show_tag);
    route.get("/author/{user}", portal::show_author);
    route.get("/search", portal::search);
    route.get("/videos", portal::videos_index);
    route.get("/videos/{video_item}", portal::show_video);
    route.get("/photos", portal::photos_index);
    route.get("/photos/{photo_gallery}", portal::show_photo);
    route.get("/sitemap", portal::html_sitemap);
    route.post("/locale", locale::update);
    route.post("/polls/{poll}/vote", polls::vote);
    route.get("/ads/{ad}/click", ads::click);
    route.post("/ads/{ad}/impression", ads::impression);

    // SEO: Dynamic Sitemap, RSS Feed & Robots
    route.get("/sitemap.xml", seo::sitemap);
    route.get("/rss.xml", seo::rss);
    route.get("/robots.txt", seo::robots);

    // Reader & Staff Authentication
    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", auth::show_login);
        route.post("/login", auth::login);
        route.get("/register", auth::show_register);
        route.post("/register", auth::register);
    });
    route.post("/logout", auth::logout);

    // Reader Comments
    route.middleware(Authenticate).group(|route| {
        route.post("/news/{article}/comments", comments::store);
        route.delete("/comments/{comment}", comments::destroy);
    });

    // RBAC-Protected Newsroom Admin Panel (secret configurable prefix)
    route.middleware(Authenticate)
        .prefix(admin_prefix)
        .group(|route| {
            route.get("/", admin::dashboard::show);

            route.get("/articles", admin::articles::index);
            route.get("/articles/create", admin::articles::create);
            route.post("/articles", admin::articles::store);
            route.get("/articles/{article}/edit", admin::articles::edit);
            route.put("/articles/{article}", admin::articles::update);
            route.delete("/articles/{article}", admin::articles::destroy);
            route.post("/articles/{article}/workflow", admin::article_workflow::store);

            route.get("/categories", admin::categories::index);
            route.post("/categories", admin::categories::store);
            route.put("/categories/{category}", admin::categories::update);
            route.delete("/categories/{category}", admin::categories::destroy);

            route.get("/tags", admin::tags::index);
            route.post("/tags", admin::tags::store);
            route.put("/tags/{tag}", admin::tags::update);
            route.delete("/tags/{tag}", admin::tags::destroy);

            route.get("/menus", admin::menus::index);
            route.post("/menus", admin::menus::store);
            route.post("/menus/reorder", admin::menus::reorder);
            route.put("/menus/{menu_item}", admin::menus::update);
            route.delete("/menus/{menu_item}", admin::menus::destroy);

            route.get("/comments", admin::comments::index);
            route.put("/comments/{comment}", admin::comments::update);
            route.delete("/comments/{comment}", admin::comments::destroy);

            route.get("/settings", admin::settings::index);
            route.post("/settings", admin::settings::update);

            route.get("/users", admin::users::index);
            route.post("/users", admin::users::store);
            route.put("/users/{user}", admin::users::update);

            route.get("/roles", admin::roles::index);
            route.put("/roles/{role}", admin::roles::update);

            route.get("/curation", admin::curation::index);
            route.post("/curation", admin::curation::update);

            route.get("/breaking", admin::breaking::index);
            route.post("/breaking", admin::breaking::store);
            route.put("/breaking/{breaking_news}", admin::breaking::update);
            route.delete("/breaking/{breaking_news}", admin::breaking::destroy);

            route.get("/videos", admin::videos::index);
            route.post("/videos", admin::videos::store);
            route.put("/videos/{video_item}", admin::videos::update);
            route.delete("/videos/{video_item}", admin::videos::destroy);

            route.get("/photos", admin::photos::index);
            route.post("/photos", admin::photos::store);
            route.put("/photos/{photo_gallery}", admin::photos::update);
            route.delete("/photos/{photo_gallery}", admin::photos::destroy);

            route.get("/polls", admin::polls::index);
            route.post("/polls", admin::polls::store);
            route.put("/polls/{poll}", admin::polls::update);
            route.delete("/polls/{poll}", admin::polls::destroy);

            route.get("/ads", admin::ads::index);
            route.post("/ads", admin::ads::store);
            route.put("/ads/{ad}", admin::ads::update);
            route.delete("/ads/{ad}", admin::ads::destroy);

            route.post("/uploads", admin::uploads::store);

            route.get("/audit-logs", admin::audit_logs::index);
        });

    route.fallback(async || laravel::abort(404));
}
