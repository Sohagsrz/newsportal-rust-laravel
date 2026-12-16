use laravel::inertia::{self, Props, props};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde_json::json;
use std::collections::HashMap;

use crate::models::{Ad, BreakingNews, Category, MenuItem, SiteSetting, User};

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let user: Option<User> = request.user().await?;

        let (roles, permissions, admin_path) = if let Some(ref u) = user {
            let roles = u.role_slugs().await?;
            let perms = u.permission_slugs().await?;
            let is_staff = roles.iter().any(|r| r != "reader");
            let path = if is_staff {
                Some(crate::routes::web::normalize_admin_path(
                    laravel::config()
                        .section::<crate::config::services::Admin>()
                        .path
                        .as_deref(),
                ))
            } else {
                None
            };
            (roles, perms, path)
        } else {
            (Vec::new(), Vec::new(), None)
        };

        let categories = Category::query()
            .filter(Category::is_active.eq(true))
            .order_by(Category::sort_order.asc())
            .get()
            .await?;

        let breaking_news = BreakingNews::query()
            .filter(BreakingNews::is_active.eq(true))
            .with(BreakingNews::article)
            .order_by(BreakingNews::priority.desc())
            .order_by(BreakingNews::id.desc())
            .limit(5)
            .get()
            .await?;

        let menu_items = MenuItem::query()
            .filter(MenuItem::is_active.eq(true))
            .order_by(MenuItem::sort_order.asc())
            .order_by(MenuItem::id.asc())
            .get()
            .await?;

        let now = Timestamp::from(laravel::now());
        let active_ads = Ad::query()
            .filter(
                Ad::is_active.eq(true)
                    & (Ad::starts_at.is_null() | Ad::starts_at.le(now))
                    & (Ad::ends_at.is_null() | Ad::ends_at.ge(now)),
            )
            .order_by(Ad::priority.desc())
            .order_by(Ad::id.desc())
            .get()
            .await?;

        let setting_rows = SiteSetting::query().get().await?;
        let mut site_settings = HashMap::new();
        for row in setting_rows {
            site_settings.insert(row.key, row.value);
        }

        let default_locale = site_settings
            .get("default_locale")
            .cloned()
            .unwrap_or_else(|| "bn".to_string());

        let locale = request
            .session()
            .ok()
            .and_then(|session| session.get::<String>("locale"))
            .unwrap_or(default_locale);

        Ok(props! {
            name => laravel::config().app.name.clone(),
            auth => json!({
                "user": user,
                "roles": roles,
                "permissions": permissions,
            }),
            categories => categories,
            breakingNews => breaking_news,
            menuItems => menu_items,
            activeAds => active_ads,
            siteSettings => site_settings,
            locale => locale,
            adminPath => admin_path,
            status => request.session().ok().and_then(|session| session.get::<String>("status")),
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}
