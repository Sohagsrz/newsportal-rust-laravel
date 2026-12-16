use app::models::{Article, User};
use app::seeders;
use laravel::testing::prelude::*;

#[laravel::test]
async fn public_portal_pages_render_with_seeded_content(app: Application) {
    seeders::database().await.unwrap();

    app.get("/")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Portal/Home");

    app.get("/category/bangladesh")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Portal/Category");

    app.get("/news/metro-rail-elevated-expressway-dhaka-traffic")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Portal/Article");

    app.get("/search?q=মেট্রোরেল")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Portal/Search");

    app.get("/sitemap.xml").await.assert_ok();
    app.get("/sitemap").await.assert_ok();
    app.get("/videos").await.assert_ok();
    app.get("/photos").await.assert_ok();
    app.get("/rss.xml").await.assert_ok();
    app.get("/robots.txt").await.assert_ok();
}

#[laravel::test]
async fn guests_are_redirected_from_admin_panel(app: Application) {
    app.get("/admin").await.assert_redirect();
}

#[laravel::test]
async fn rbac_enforces_reporter_vs_editor_workflow(app: Application) {
    seeders::database().await.unwrap();

    let reporter = User::query()
        .filter(User::email.eq("reporter@prothomnews.test"))
        .first_or_fail()
        .await
        .unwrap();

    let editor = User::query()
        .filter(User::email.eq("editor@prothomnews.test"))
        .first_or_fail()
        .await
        .unwrap();

    let cat = app::models::Category::query()
        .first_or_fail()
        .await
        .unwrap();

    // Reporter can access admin dashboard and create a draft
    app.get("/admin").acting_as(&reporter).await.assert_ok();

    app.post("/admin/articles")
        .json(&json!({
            "title": "নতুন অর্থনৈতিক করিডোর ঘোষণা",
            "slug": "new-economic-corridor",
            "summary": "সংক্ষিপ্ত সারসংক্ষেপ",
            "body": "বিস্তারিত প্রতিবেদন এখানে।",
            "category_id": cat.id,
            "language": "bn"
        }))
        .acting_as(&reporter)
        .await
        .assert_redirect();

    let created = Article::query()
        .filter(Article::slug.eq("new-economic-corridor"))
        .first_or_fail()
        .await
        .unwrap();
    assert_eq!(created.status, "draft");

    // Reporter can submit for review
    app.post("/admin/articles/new-economic-corridor/workflow")
        .json(&json!({ "status": "pending_review" }))
        .acting_as(&reporter)
        .await
        .assert_redirect();

    // Reporter CANNOT publish directly (403)
    app.post("/admin/articles/new-economic-corridor/workflow")
        .json(&json!({ "status": "published" }))
        .acting_as(&reporter)
        .await
        .assert_forbidden();

    // Reporter CANNOT manage roles (403)
    app.get("/admin/roles")
        .acting_as(&reporter)
        .await
        .assert_forbidden();

    // Chief Editor CAN publish the submitted story
    app.post("/admin/articles/new-economic-corridor/workflow")
        .json(&json!({ "status": "published", "note": "Approved for front page" }))
        .acting_as(&editor)
        .await
        .assert_redirect();

    let published = Article::query()
        .filter(Article::slug.eq("new-economic-corridor"))
        .first_or_fail()
        .await
        .unwrap();
    assert_eq!(published.status, "published");
    assert!(published.published_at.is_some());

    // Now visible on public portal
    app.get("/news/new-economic-corridor").await.assert_ok();
}

#[laravel::test]
async fn reader_can_register_comment_and_switch_locale(app: Application) {
    seeders::database().await.unwrap();

    // Reader registers
    app.post("/register")
        .json(&json!({
            "name": "Hasan Mahmud",
            "email": "hasan@example.com",
            "password": "password123"
        }))
        .await
        .assert_redirect();

    let reader = User::query()
        .filter(User::email.eq("hasan@example.com"))
        .first_or_fail()
        .await
        .unwrap();

    // Reader CANNOT access admin panel or menu builder
    app.get("/admin").acting_as(&reader).await.assert_forbidden();
    app.get("/admin/menus")
        .acting_as(&reader)
        .await
        .assert_forbidden();

    // Reader CAN post a comment on an article
    app.post("/news/metro-rail-elevated-expressway-dhaka-traffic/comments")
        .json(&json!({ "body": "খুবই গুরুত্বপূর্ণ উদ্যোগ!" }))
        .acting_as(&reader)
        .await
        .assert_redirect();

    // Locale switcher works
    app.post("/locale")
        .json(&json!({ "locale": "en" }))
        .await
        .assert_redirect();
}

#[laravel::test]
async fn mobile_and_admin_rest_apis_work_with_bearer_auth(app: Application) {
    seeders::database().await.unwrap();

    // Public mobile endpoints
    app.get("/api/v1/config").await.assert_ok();
    app.get("/api/v1/home").await.assert_ok();
    app.get("/api/v1/articles").await.assert_ok();

    // Unauthenticated admin API returns 401
    app.post("/api/v1/admin/users")
        .json(&json!({
            "name": "Unauthorized",
            "email": "unauth@example.com",
            "password": "password123"
        }))
        .await
        .assert_unauthorized();

    // Login via API to get Bearer token
    let login_res = app
        .post("/api/v1/auth/login")
        .json(&json!({
            "email": "admin@prothomnews.test",
            "password": "password",
            "device_name": "test-suite"
        }))
        .await;
    login_res.assert_ok();

    let login_body: serde_json::Value = login_res.json();
    let token = login_body["token"].as_str().expect("bearer token");
    let auth_header = format!("Bearer {token}");

    // /api/v1/auth/me works with Bearer token
    app.get("/api/v1/auth/me")
        .header("authorization", &auth_header)
        .await
        .assert_ok();

    // Fetch roles via Admin API
    let roles_res = app
        .get("/api/v1/admin/roles")
        .header("authorization", &auth_header)
        .await;
    roles_res.assert_ok();
    let roles_body: serde_json::Value = roles_res.json();
    let role_id = roles_body["data"][0]["id"].as_u64().expect("role id");

    // Create a new Admin user via API
    let create_user_res = app
        .post("/api/v1/admin/users")
        .header("authorization", &auth_header)
        .json(&json!({
            "name": "API Admin",
            "email": "api-admin@bartayan.news",
            "password": "Password123!",
            "designation": "Managing Editor",
            "role_ids": [role_id]
        }))
        .await;
    create_user_res.assert_created();

    // Create a Tag via Admin API
    let create_tag_res = app
        .post("/api/v1/admin/tags")
        .header("authorization", &auth_header)
        .json(&json!({
            "name": "মোবাইল অ্যাপ",
            "slug": "mobile-app"
        }))
        .await;
    create_tag_res.assert_created();
}
