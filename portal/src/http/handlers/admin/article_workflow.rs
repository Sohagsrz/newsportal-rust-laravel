use laravel::auth::Authenticated;
use laravel::prelude::*;
use laravel::validation::Valid;

use crate::actions::workflow;
use crate::http::handlers::admin::articles;
use crate::models::{Article, ArticlePolicy, User};

#[laravel::input]
#[validate(authenticated)]
pub struct WorkflowTransitionInput {
    #[validate(required)]
    pub status: String,
    pub note: Option<String>,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    article: Article,
    Valid(input): Valid<WorkflowTransitionInput>,
) -> laravel::Result<Redirect> {
    match input.status.as_str() {
        "pending_review" => user.authorize(ArticlePolicy::submit, &article).await?,
        "changes_requested" | "approved" => {
            user.authorize(ArticlePolicy::review, &article).await?
        }
        "published" | "scheduled" | "archived" => {
            user.authorize(ArticlePolicy::publish, &article).await?
        }
        "draft" => user.authorize(ArticlePolicy::update, &article).await?,
        _ => return Err(laravel::Error::msg("Invalid workflow status")),
    }

    let updated = workflow::transition_article(
        article,
        &user,
        &input.status,
        input.note.as_deref(),
    )
    .await?;

    Ok(redirect!(articles::edit, &updated).with(
        "status",
        format!("Article status updated to {}.", updated.status),
    ))
}
