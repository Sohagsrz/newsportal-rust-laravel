use laravel::auth::Authenticated;
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::Valid;

use crate::http::handlers::portal;
use crate::models::{Article, Comment, CommentPolicy, SiteSetting, User};

#[laravel::input]
#[validate(authenticated)]
pub struct CommentInput {
    #[validate(required, max_length(2000))]
    pub body: String,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    article: Article,
    Valid(input): Valid<CommentInput>,
) -> laravel::Result<Redirect> {
    let require_approval = SiteSetting::query()
        .filter(SiteSetting::key.eq("comments_require_approval"))
        .first()
        .await?
        .map(|s| s.value == "true")
        .unwrap_or(false);

    let status = if require_approval {
        "pending".to_string()
    } else {
        "approved".to_string()
    };

    create!(Comment {
        article_id: article.id,
        user_id: user.id,
        body: input.body,
        status,
    })
    .await?;

    let msg = if require_approval {
        "Your comment has been submitted for moderation."
    } else {
        "Comment posted."
    };

    Ok(redirect!(portal::show_article, &article).with("status", msg))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    comment: Comment,
) -> laravel::Result<Redirect> {
    user.authorize(CommentPolicy::delete, &comment).await?;

    comment.delete().await?;

    Ok(Redirect::back().with("status", "Comment removed."))
}
