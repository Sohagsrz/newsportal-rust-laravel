use laravel::db;
use laravel::model::update;
use laravel::time::Timestamp;

use crate::actions::audit;
use crate::models::{Article, User};

pub fn is_valid_transition(from: &str, to: &str) -> bool {
    matches!(
        (from, to),
        ("draft", "pending_review")
            | ("draft", "published")
            | ("pending_review", "changes_requested")
            | ("pending_review", "approved")
            | ("pending_review", "published")
            | ("changes_requested", "pending_review")
            | ("changes_requested", "draft")
            | ("approved", "published")
            | ("approved", "scheduled")
            | ("scheduled", "published")
            | ("published", "archived")
            | ("archived", "draft")
    )
}

pub async fn save_revision(
    article: &Article,
    user_id: u64,
    note: Option<&str>,
) -> laravel::Result<()> {
    let article_id = article.id as i64;
    let uid = user_id as i64;
    let title = &article.title;
    let summary = &article.summary;
    let body = &article.body;
    let status = &article.status;
    let created_at = Timestamp::from(laravel::now());

    db::query!(
        "INSERT INTO article_revisions (article_id, user_id, title, summary, body, status, note, created_at)
         VALUES ({article_id}, {uid}, {title}, {summary}, {body}, {status}, {note}, {created_at})"
    )
    .statement()
    .await?;

    Ok(())
}

pub async fn transition_article(
    mut article: Article,
    actor: &User,
    next_status: &str,
    note: Option<&str>,
) -> laravel::Result<Article> {
    if !is_valid_transition(&article.status, next_status) {
        return Err(laravel::Error::msg(format!(
            "Invalid workflow transition from '{}' to '{}'",
            article.status, next_status
        )));
    }

    let previous_status = article.status.clone();
    let published_at = if next_status == "published" && article.published_at.is_none() {
        Some(Timestamp::from(laravel::now()))
    } else {
        article.published_at
    };

    let editor_id = if matches!(
        next_status,
        "changes_requested" | "approved" | "published" | "archived"
    ) {
        Some(actor.id)
    } else {
        article.editor_id
    };

    update!(article {
        status: next_status.to_string(),
        editor_id,
        published_at,
    })
    .await?;

    save_revision(&article, actor.id, note).await?;

    let details = format!("{previous_status} -> {next_status}");
    audit::record(
        Some(actor.id),
        &format!("article.{next_status}"),
        "Article",
        Some(article.id),
        Some(&details),
    )
    .await?;

    Ok(article)
}
