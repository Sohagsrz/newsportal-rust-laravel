use laravel::auth::{Access, policy};
use laravel::model::{BelongsTo, BelongsToMany, Faker, HasMany, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::{Category, Tag, User};

#[model(route_key = "slug")]
pub struct Article {
    pub id: u64,
    pub title: String,
    pub subtitle: Option<String>,
    pub kicker: Option<String>,
    pub slug: String,
    pub summary: String,
    pub body: String,
    #[default]
    pub status: String,
    #[default]
    pub language: String,
    pub featured_image: Option<String>,
    pub image_caption: Option<String>,
    pub image_credit: Option<String>,
    #[default]
    pub is_breaking: bool,
    #[default]
    pub is_featured: bool,
    #[default]
    pub view_count: i64,
    pub author_id: u64,
    pub editor_id: Option<u64>,
    pub category_id: u64,
    pub published_at: Option<Timestamp>,
    pub scheduled_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to(foreign_key = "author_id")]
    pub author: BelongsTo<User>,
    #[belongs_to(foreign_key = "editor_id")]
    pub editor: BelongsTo<Option<User>>,
    #[belongs_to]
    pub category: BelongsTo<Category>,
    #[belongs_to_many(
        table = "article_tag",
        foreign_join_key = "article_id",
        related_join_key = "tag_id"
    )]
    pub tags: BelongsToMany<Tag>,
    #[has_many]
    pub revisions: HasMany<ArticleRevision>,
}

#[model]
pub struct ArticleRevision {
    pub id: u64,
    pub article_id: u64,
    pub user_id: u64,
    pub title: String,
    pub summary: String,
    pub body: String,
    pub status: String,
    pub note: Option<String>,
    pub created_at: Timestamp,

    #[belongs_to]
    pub user: BelongsTo<User>,
}

pub struct ArticlePolicy;

#[policy]
impl ArticlePolicy {
    pub async fn view_any(user: &User) -> laravel::Result<bool> {
        Ok(user.has_permission("articles.create").await?
            || user.has_permission("articles.edit_any").await?
            || user.has_permission("articles.review").await?)
    }

    pub async fn create(user: &User) -> laravel::Result<bool> {
        user.has_permission("articles.create").await
    }

    pub async fn update(user: &User, article: &Article) -> laravel::Result<Access> {
        if user.has_permission("articles.edit_any").await? {
            return Ok(Access::allow());
        }

        if user.has_permission("articles.edit_own").await? && article.author_id == user.id {
            if article.status == "published" {
                return Ok(Access::deny("Published articles can only be edited by an editor."));
            }
            return Ok(Access::allow());
        }

        Ok(Access::deny("You do not have permission to edit this article."))
    }

    pub async fn submit(user: &User, article: &Article) -> laravel::Result<bool> {
        if !user.has_permission("articles.submit").await? {
            return Ok(false);
        }

        Ok(article.author_id == user.id || user.has_permission("articles.edit_any").await?)
    }

    pub async fn review(user: &User, _article: &Article) -> laravel::Result<bool> {
        user.has_permission("articles.review").await
    }

    pub async fn publish(user: &User, _article: &Article) -> laravel::Result<bool> {
        user.has_permission("articles.publish").await
    }

    pub async fn delete(user: &User, article: &Article) -> laravel::Result<bool> {
        if user.has_permission("articles.delete").await? {
            return Ok(true);
        }

        Ok(user.has_permission("articles.edit_own").await?
            && article.author_id == user.id
            && article.status == "draft")
    }
}

#[factory(Article)]
pub struct ArticleFactory;

impl ArticleFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Article> {
        let title = fake.sentence();
        let slug = format!("article-{}", fake.uuid());

        create!(Article {
            title,
            subtitle: None::<String>,
            kicker: Some("বিশেষ প্রতিবেদন".to_string()),
            slug,
            summary: fake.paragraph(),
            body: fake.paragraphs(4),
            status: "published".to_string(),
            language: "bn".to_string(),
            featured_image: None::<String>,
            image_caption: None::<String>,
            image_credit: None::<String>,
            author_id: 1,
            category_id: 1,
            published_at: Some(laravel::now()),
        })
    }
}
