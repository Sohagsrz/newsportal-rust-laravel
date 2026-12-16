use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;

use crate::http::handlers::{admin, auth, portal, seo};

pub fn routes(route: &mut Router) {
    // Public Prothom Alo News Portal
    route.get("/", portal::home);
    route.get("/news/{article}", portal::show_article);
    route.get("/category/{category}", portal::show_category);
    route.get("/search", portal::search);

    // SEO: Dynamic Sitemap, RSS Feed & Robots
    route.get("/sitemap.xml", seo::sitemap);
    route.get("/rss.xml", seo::rss);
    route.get("/robots.txt", seo::robots);

    // Authentication
    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", auth::show_login);
        route.post("/login", auth::login);
    });
    route.post("/logout", auth::logout);

    // RBAC-Protected Newsroom Admin Panel
    route.middleware(Authenticate)
        .prefix("/admin")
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

            route.get("/users", admin::users::index);
            route.post("/users", admin::users::store);
            route.put("/users/{target}", admin::users::update);

            route.get("/roles", admin::roles::index);
            route.put("/roles/{role}", admin::roles::update);

            route.get("/curation", admin::curation::index);
            route.post("/curation", admin::curation::update);

            route.get("/breaking", admin::breaking::index);
            route.post("/breaking", admin::breaking::store);
            route.put("/breaking/{item}", admin::breaking::update);
            route.delete("/breaking/{item}", admin::breaking::destroy);

            route.get("/audit-logs", admin::audit_logs::index);
        });

    route.fallback(async || laravel::abort(404));
}
