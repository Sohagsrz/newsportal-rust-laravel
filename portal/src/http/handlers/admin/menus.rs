use laravel::auth::Authenticated;
use laravel::db;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::Valid;

use crate::actions::audit;
use crate::models::{Category, MenuItem, MenuPolicy, User};

#[laravel::input]
#[validate(authenticated)]
pub struct MenuItemInput {
    #[validate(required)]
    pub location: String,
    #[validate(required, max_length(120))]
    pub label_bn: String,
    #[validate(required, max_length(120))]
    pub label_en: String,
    #[validate(required, max_length(255))]
    pub url: String,
    #[serde(default)]
    pub sort_order: i32,
    #[serde(default = "default_true")]
    pub is_active: bool,
    #[serde(default)]
    pub open_in_new_tab: bool,
}

fn default_true() -> bool {
    true
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(MenuPolicy::manage, ()).await?;

    let items = MenuItem::query()
        .order_by(MenuItem::location.asc())
        .order_by(MenuItem::sort_order.asc())
        .order_by(MenuItem::id.asc())
        .get()
        .await?;

    let categories = Category::query()
        .order_by(Category::sort_order.asc())
        .get()
        .await?;

    Ok(inertia::render(
        "Admin/Menus/Index",
        props! { items, categories },
    ))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<MenuItemInput>,
) -> laravel::Result<Redirect> {
    user.authorize(MenuPolicy::manage, ()).await?;

    let item = create!(MenuItem {
        location: input.location,
        label_bn: input.label_bn,
        label_en: input.label_en,
        url: input.url,
        sort_order: input.sort_order,
        is_active: input.is_active,
        open_in_new_tab: input.open_in_new_tab,
    })
    .await?;

    audit::record(
        Some(user.id),
        "menu.created",
        "MenuItem",
        Some(item.id),
        Some(&item.label_en),
    )
    .await?;

    Ok(redirect!(index).with("status", "Menu item added."))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut item: MenuItem,
    Valid(input): Valid<MenuItemInput>,
) -> laravel::Result<Redirect> {
    user.authorize(MenuPolicy::manage, ()).await?;

    update!(item {
        location: input.location,
        label_bn: input.label_bn,
        label_en: input.label_en,
        url: input.url,
        sort_order: input.sort_order,
        is_active: input.is_active,
        open_in_new_tab: input.open_in_new_tab,
    })
    .await?;

    audit::record(
        Some(user.id),
        "menu.updated",
        "MenuItem",
        Some(item.id),
        Some(&item.label_en),
    )
    .await?;

    Ok(redirect!(index).with("status", "Menu item updated."))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    item: MenuItem,
) -> laravel::Result<Redirect> {
    user.authorize(MenuPolicy::manage, ()).await?;

    let id = item.id;
    let label = item.label_en.clone();
    item.delete().await?;

    audit::record(
        Some(user.id),
        "menu.deleted",
        "MenuItem",
        Some(id),
        Some(&label),
    )
    .await?;

    Ok(redirect!(index).with("status", "Menu item removed."))
}

#[laravel::input]
#[validate(authenticated)]
pub struct ReorderMenuInput {
    pub ids: Vec<u64>,
}

pub async fn reorder(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<ReorderMenuInput>,
) -> laravel::Result<Redirect> {
    user.authorize(MenuPolicy::manage, ()).await?;

    for (idx, id) in input.ids.iter().enumerate() {
        let mid = *id as i64;
        let order = idx as i32;
        db::query!("UPDATE menu_items SET sort_order = {order} WHERE id = {mid}")
            .statement()
            .await?;
    }

    audit::record(Some(user.id), "menu.reordered", "MenuItem", None, None).await?;

    Ok(redirect!(index).with("status", "Menu order saved."))
}
