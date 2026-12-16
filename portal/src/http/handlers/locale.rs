use laravel::prelude::*;
use laravel::validation::Valid;

#[laravel::input]
#[validate(anyone)]
pub struct LocaleInput {
    #[validate(required)]
    pub locale: String,
}

pub async fn update(session: Session, Valid(input): Valid<LocaleInput>) -> laravel::Result<Redirect> {
    let lang = match input.locale.as_str() {
        "en" => "en",
        _ => "bn",
    };

    session.put("locale", lang.to_string());

    Ok(Redirect::back())
}
