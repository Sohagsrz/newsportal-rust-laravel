use laravel::auth::Authenticated;
use laravel::db;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::validation::Valid;
use std::collections::HashMap;

use crate::actions::audit;
use crate::models::{SettingPolicy, SiteSetting, User};

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateSettingsInput {
    #[validate(required)]
    pub default_locale: String,
    #[validate(required)]
    pub enabled_locales: String,
    #[validate(required)]
    pub site_name_bn: String,
    #[validate(required)]
    pub site_name_en: String,
    #[validate(required)]
    pub tagline_bn: String,
    #[validate(required)]
    pub tagline_en: String,
    #[serde(default)]
    pub site_description_bn: String,
    #[serde(default)]
    pub site_description_en: String,
    #[serde(default)]
    pub site_logo: String,
    #[serde(default)]
    pub site_favicon: String,
    #[serde(default)]
    pub contact_email: String,
    #[serde(default)]
    pub copyright_text: String,
    #[serde(default)]
    pub comments_require_approval: bool,
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(SettingPolicy::manage, ()).await?;

    let rows = SiteSetting::query().get().await?;
    let mut settings = HashMap::new();
    for row in rows {
        settings.insert(row.key, row.value);
    }

    Ok(inertia::render("Admin/Settings/Index", props! { settings }))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<UpdateSettingsInput>,
) -> laravel::Result<Redirect> {
    user.authorize(SettingPolicy::manage, ()).await?;

    let now = Timestamp::from(laravel::now());
    let approval_str = if input.comments_require_approval {
        "true"
    } else {
        "false"
    };

    let pairs = [
        ("default_locale", input.default_locale.as_str()),
        ("enabled_locales", input.enabled_locales.as_str()),
        ("site_name_bn", input.site_name_bn.as_str()),
        ("site_name_en", input.site_name_en.as_str()),
        ("tagline_bn", input.tagline_bn.as_str()),
        ("tagline_en", input.tagline_en.as_str()),
        ("site_description_bn", input.site_description_bn.as_str()),
        ("site_description_en", input.site_description_en.as_str()),
        ("site_logo", input.site_logo.as_str()),
        ("site_favicon", input.site_favicon.as_str()),
        ("contact_email", input.contact_email.as_str()),
        ("copyright_text", input.copyright_text.as_str()),
        ("comments_require_approval", approval_str),
    ];

    for (key, value) in pairs {
        db::query!(
            "INSERT INTO site_settings (key, value, created_at, updated_at)
             VALUES ({key}, {value}, {now}, {now})
             ON CONFLICT (key)
             DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at"
        )
        .statement()
        .await?;
    }

    audit::record(
        Some(user.id),
        "settings.updated",
        "SiteSetting",
        None,
        Some(&format!("default_locale={}", input.default_locale)),
    )
    .await?;

    Ok(redirect!(index).with("status", "Site & language settings saved."))
}
