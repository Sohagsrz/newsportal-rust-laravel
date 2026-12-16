use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::Valid;

use crate::actions::audit;
use crate::models::{Category, CategoryPolicy, User};

#[laravel::input(fills = Category)]
#[validate(authenticated)]
pub struct CategoryInput {
    #[validate(required, max_length(120))]
    pub name: String,
    #[validate(required, max_length(120))]
    pub name_bn: String,
    #[validate(required, max_length(120))]
    pub slug: String,
    pub description: Option<String>,
    #[serde(default)]
    pub sort_order: i32,
    #[serde(default = "default_true")]
    pub is_active: bool,
}

fn default_true() -> bool {
    true
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(CategoryPolicy::manage, ()).await?;

    let categories = Category::query()
        .order_by(Category::sort_order.asc())
        .order_by(Category::id.asc())
        .get()
        .await?;

    Ok(inertia::render("Admin/Categories/Index", props! { categories }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<CategoryInput>,
) -> laravel::Result<Redirect> {
    user.authorize(CategoryPolicy::manage, ()).await?;

    let category = create!(Category {
        name: input.name,
        name_bn: input.name_bn,
        slug: input.slug,
        description: input.description,
        sort_order: input.sort_order,
        is_active: input.is_active,
    })
    .await?;

    audit::record(
        Some(user.id),
        "category.created",
        "Category",
        Some(category.id),
        Some(&category.name),
    )
    .await?;

    Ok(redirect!(index).with("status", "Category created."))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut category: Category,
    Valid(input): Valid<CategoryInput>,
) -> laravel::Result<Redirect> {
    user.authorize(CategoryPolicy::manage, ()).await?;

    update!(category {
        name: input.name,
        name_bn: input.name_bn,
        slug: input.slug,
        description: input.description,
        sort_order: input.sort_order,
        is_active: input.is_active,
    })
    .await?;

    audit::record(
        Some(user.id),
        "category.updated",
        "Category",
        Some(category.id),
        Some(&category.name),
    )
    .await?;

    Ok(redirect!(index).with("status", "Category updated."))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    category: Category,
) -> laravel::Result<Redirect> {
    user.authorize(CategoryPolicy::manage, ()).await?;

    let id = category.id;
    let name = category.name.clone();
    category.delete().await?;

    audit::record(
        Some(user.id),
        "category.deleted",
        "Category",
        Some(id),
        Some(&name),
    )
    .await?;

    Ok(redirect!(index).with("status", "Category deleted."))
}
