use laravel::db;
use laravel::prelude::*;
use laravel::validation::Valid;

use crate::models::Poll;

#[laravel::input]
#[validate(anyone)]
pub struct VoteInput {
    #[validate(required)]
    pub choice: String,
}

pub async fn vote(
    session: Session,
    poll: Poll,
    Valid(input): Valid<VoteInput>,
) -> laravel::Result<Redirect> {
    let key = format!("voted_poll_{}", poll.id);
    if session.get::<bool>(&key).unwrap_or(false) {
        return Ok(Redirect::back().with("status", "You have already voted in this poll."));
    }

    let pid = poll.id as i64;
    match input.choice.as_str() {
        "a" => {
            db::query!("UPDATE polls SET votes_a = votes_a + 1 WHERE id = {pid}")
                .statement()
                .await?;
        }
        "b" => {
            db::query!("UPDATE polls SET votes_b = votes_b + 1 WHERE id = {pid}")
                .statement()
                .await?;
        }
        "c" if poll.option_c.is_some() => {
            db::query!("UPDATE polls SET votes_c = votes_c + 1 WHERE id = {pid}")
                .statement()
                .await?;
        }
        _ => return Err(laravel::Error::msg("Invalid poll choice")),
    }

    session.put(&key, true);

    Ok(Redirect::back().with("status", "Thank you for voting!"))
}
