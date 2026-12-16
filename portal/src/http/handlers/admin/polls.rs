use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::Valid;

use crate::actions::audit;
use crate::models::{MediaPollPolicy, Poll, User};

#[laravel::input]
#[validate(authenticated)]
pub struct PollInput {
    #[validate(required, max_length(255))]
    pub question: String,
    pub question_en: Option<String>,
    #[validate(required, max_length(120))]
    pub option_a: String,
    #[validate(required, max_length(120))]
    pub option_b: String,
    pub option_c: Option<String>,
    #[serde(default = "default_true")]
    pub is_active: bool,
}

fn default_true() -> bool {
    true
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    user.authorize(MediaPollPolicy::manage, ()).await?;

    let polls = Poll::query().order_by(Poll::id.desc()).get().await?;

    Ok(inertia::render("Admin/Polls/Index", props! { polls }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<PollInput>,
) -> laravel::Result<Redirect> {
    user.authorize(MediaPollPolicy::manage, ()).await?;

    let option_c = input.option_c.filter(|s| !s.trim().is_empty());

    let poll = create!(Poll {
        question: input.question,
        question_en: input.question_en,
        option_a: input.option_a,
        option_b: input.option_b,
        option_c,
        is_active: input.is_active,
    })
    .await?;

    audit::record(
        Some(user.id),
        "poll.created",
        "Poll",
        Some(poll.id),
        Some(&poll.question),
    )
    .await?;

    Ok(redirect!(index).with("status", "Poll created."))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut poll: Poll,
    Valid(input): Valid<PollInput>,
) -> laravel::Result<Redirect> {
    user.authorize(MediaPollPolicy::manage, ()).await?;

    let option_c = input.option_c.filter(|s| !s.trim().is_empty());

    update!(poll {
        question: input.question,
        question_en: input.question_en,
        option_a: input.option_a,
        option_b: input.option_b,
        option_c,
        is_active: input.is_active,
    })
    .await?;

    Ok(redirect!(index).with("status", "Poll updated."))
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    poll: Poll,
) -> laravel::Result<Redirect> {
    user.authorize(MediaPollPolicy::manage, ()).await?;

    poll.delete().await?;
    Ok(redirect!(index).with("status", "Poll deleted."))
}
