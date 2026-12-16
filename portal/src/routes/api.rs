use laravel::prelude::*;
use serde_json::json;

use crate::http::handlers::api;

pub fn routes(route: &mut Router) {
    route.get("/version", async || Json(json!({ "laravel": laravel::VERSION })));

    route.prefix("/v1").group(|route| {
        // ── Authentication (Bearer Token) ───────────────────────────────────
        route.post("/auth/login", api::auth::login);
        route.post("/auth/register", api::auth::register);
        route.get("/auth/me", api::auth::me);
        route.post("/auth/logout", api::auth::logout);
        route.post("/auth/logout-all", api::auth::logout_all);

        // ── Public Mobile App Endpoints ─────────────────────────────────────
        route.get("/config", api::public::config);
        route.get("/home", api::public::home);
        route.get("/articles", api::public::articles);
        route.get("/articles/{article}", api::public::show_article);
        route.get("/categories", api::public::categories);
        route.get("/tags", api::public::tags);
        route.get("/authors/{user}", api::public::show_author);
        route.get("/videos", api::public::videos);
        route.get("/videos/{video_item}", api::public::show_video);
        route.get("/photos", api::public::photos);
        route.get("/photos/{photo_gallery}", api::public::show_photo);
        route.get("/polls", api::public::polls);
        route.post("/polls/{poll}/vote", api::public::vote_poll);
        route.post("/ads/{ad}/impression", api::public::ad_impression);
        route.get("/ads/{ad}/click", api::public::ad_click);

        // ── Reader Authenticated Endpoints (Bearer Token) ───────────────────
        route.post("/articles/{article}/comments", api::public::store_comment);
        route.delete("/comments/{comment}", api::public::destroy_comment);

        // ── Admin / Newsroom APIs (Bearer Token + RBAC) ─────────────────────
        route.prefix("/admin").group(|route| {
            route.get("/dashboard", api::admin::dashboard);

            route.get("/articles", api::admin::articles_index);
            route.post("/articles", api::admin::articles_store);
            route.get("/articles/{article}", api::admin::articles_show);
            route.put("/articles/{article}", api::admin::articles_update);
            route.delete("/articles/{article}", api::admin::articles_destroy);
            route.post("/articles/{article}/workflow", api::admin::articles_workflow);

            route.get("/categories", api::admin::categories_index);
            route.post("/categories", api::admin::categories_store);
            route.put("/categories/{category}", api::admin::categories_update);
            route.delete("/categories/{category}", api::admin::categories_destroy);

            route.get("/tags", api::admin::tags_index);
            route.post("/tags", api::admin::tags_store);
            route.put("/tags/{tag}", api::admin::tags_update);
            route.delete("/tags/{tag}", api::admin::tags_destroy);

            route.get("/videos", api::admin::videos_index);
            route.post("/videos", api::admin::videos_store);
            route.put("/videos/{video_item}", api::admin::videos_update);
            route.delete("/videos/{video_item}", api::admin::videos_destroy);

            route.get("/photos", api::admin::photos_index);
            route.post("/photos", api::admin::photos_store);
            route.put("/photos/{photo_gallery}", api::admin::photos_update);
            route.delete("/photos/{photo_gallery}", api::admin::photos_destroy);

            route.get("/polls", api::admin::polls_index);
            route.post("/polls", api::admin::polls_store);
            route.put("/polls/{poll}", api::admin::polls_update);
            route.delete("/polls/{poll}", api::admin::polls_destroy);

            route.get("/breaking", api::admin::breaking_index);
            route.post("/breaking", api::admin::breaking_store);
            route.put("/breaking/{breaking_news}", api::admin::breaking_update);
            route.delete("/breaking/{breaking_news}", api::admin::breaking_destroy);

            route.get("/ads", api::admin::ads_index);
            route.post("/ads", api::admin::ads_store);
            route.put("/ads/{ad}", api::admin::ads_update);
            route.delete("/ads/{ad}", api::admin::ads_destroy);

            route.get("/menus", api::admin::menus_index);
            route.post("/menus", api::admin::menus_store);
            route.post("/menus/reorder", api::admin::menus_reorder);
            route.put("/menus/{menu_item}", api::admin::menus_update);
            route.delete("/menus/{menu_item}", api::admin::menus_destroy);

            route.get("/comments", api::admin::comments_index);
            route.put("/comments/{comment}", api::admin::comments_update);
            route.delete("/comments/{comment}", api::admin::comments_destroy);

            route.get("/users", api::admin::users_index);
            route.post("/users", api::admin::users_store);
            route.put("/users/{user}", api::admin::users_update);
            route.get("/roles", api::admin::roles_index);

            route.get("/settings", api::admin::settings_index);
            route.put("/settings", api::admin::settings_update);

            route.get("/curation", api::admin::curation_index);
            route.put("/curation", api::admin::curation_update);
        });
    });
}
