# Bartayan News — REST API Documentation (`v1`)

Base URL: `http://localhost:8000/api/v1` (or `https://your-domain.com/api/v1`)

All endpoints accept and return `application/json`.

---

## 1. Authentication (Bearer Token)

Authenticated endpoints use **Personal Access Tokens** (`api_tokens` table) via the `Authorization` header:

```http
Authorization: Bearer bn_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
Accept: application/json
Content-Type: application/json
```

### `POST /api/v1/auth/login`
Authenticate a reader, reporter, editor, or admin and issue a Bearer token.

**Request Body:**
```json
{
  "email": "admin@prothomnews.test",
  "password": "password",
  "device_name": "flutter-ios"
}
```

**Response (`200 OK`):**
```json
{
  "token": "bn_...",
  "token_type": "Bearer",
  "user": {
    "id": 1,
    "name": "Super Admin",
    "email": "admin@prothomnews.test",
    "designation": "Editor-in-Chief",
    "is_active": true,
    "roles": [{ "id": 1, "name": "Super Admin", "slug": "super-admin" }]
  },
  "permissions": ["articles.create", "articles.publish", "users.manage", "..."]
}
```

### `POST /api/v1/auth/register`
Register a new reader account (automatically assigned the `reader` role) and receive a Bearer token.

**Request Body:**
```json
{
  "name": "Reader Name",
  "email": "reader@example.com",
  "password": "secret123",
  "device_name": "android-app"
}
```
**Response (`201 Created`):** Same shape as `/auth/login`.

### `GET /api/v1/auth/me` *(Bearer Required)*
Returns the authenticated user, their roles, and resolved permission slugs.

### `POST /api/v1/auth/logout` *(Bearer Required)*
Revokes the current Bearer token.

### `POST /api/v1/auth/logout-all` *(Bearer Required)*
Revokes all Bearer tokens issued to the current user.

---

## 2. Mobile App Public Endpoints

### `GET /api/v1/config`
Bootstrap payload for mobile app launch.
Returns:
- `site_settings`: key-value map (`site_name_bn`, `site_name_en`, `tagline_bn`, `tagline_en`, `site_description_bn`, `site_description_en`, `site_logo`, `site_favicon`, `default_locale`, `enabled_locales`, `comments_require_approval`, etc.)
- `categories`: active categories sorted by `sort_order`
- `menus`: active navigation menu items (`header` / `footer`)
- `breaking_news`: active breaking headlines with linked article
- `active_ads`: active ad campaigns

### `GET /api/v1/home`
Returns the curated front-page feed:
- `lead`: lead story
- `secondary`: up to 4 secondary stories
- `latest`: latest 15 published articles
- `most_read`: top 10 most-read published articles
- `categories`, `breaking_news`, `videos`, `photos`, `polls`

### `GET /api/v1/articles`
List published articles with filtering and pagination.

**Query Parameters:**
| Param | Type | Description |
|---|---|---|
| `category` | string | Filter by category `slug` |
| `tag` | string | Filter by tag `slug` |
| `author_id` | integer | Filter by journalist user ID |
| `q` | string | Search title, summary, body, or kicker |
| `language` | string | Filter by language (`bn` or `en`) |
| `page` | integer | Page number (default `1`) |
| `per_page` | integer | Items per page (`1`–`100`, default `20`) |

**Response (`200 OK`):**
```json
{
  "data": [ { "id": 1, "title": "...", "slug": "...", "category": {}, "author": {}, "tags": [] } ],
  "meta": { "page": 1, "per_page": 20, "total": 42 }
}
```

### `GET /api/v1/articles/{slug}`
Returns full article details (`article` with `category`, `author`, `tags`), `related` (up to 6 stories in the same category), and approved `comments`. Automatically increments `view_count`.

### `GET /api/v1/categories`
Returns all active categories.

### `GET /api/v1/tags`
Returns all story tags.

### `GET /api/v1/authors/{id}`
Returns journalist profile (`author`) and their latest published `articles`.

### `GET /api/v1/videos` & `GET /api/v1/videos/{id}`
List active video items or fetch a single video item.

### `GET /api/v1/photos` & `GET /api/v1/photos/{id}`
List active photo gallery items or fetch a single photo gallery item.

### `GET /api/v1/polls`
List active reader polls.

### `POST /api/v1/polls/{id}/vote`
Cast a vote on an active poll (`option_index`: `0`, `1`, or `2`).
```json
{ "option_index": 0 }
```

### `POST /api/v1/ads/{id}/impression`
Increment ad impression counter.

### `GET /api/v1/ads/{id}/click`
Increment ad click counter and return `{ "target_url": "https://..." }`.

---

## 3. Reader Authenticated Endpoints *(Bearer Required)*

### `POST /api/v1/articles/{slug}/comments`
Post a comment on a published article. Respects `comments_require_approval` site setting.
```json
{ "body": "খুবই তথ্যবহুল প্রতিবেদন।" }
```

### `DELETE /api/v1/comments/{id}`
Delete the authenticated user's own comment (or any comment if moderator).

---

## 4. Admin & Newsroom APIs (`/api/v1/admin/...`)

All Admin API routes require `Authorization: Bearer <token>` and enforce the exact **RBAC permissions** configured in the newsroom.

### Dashboard
- `GET /api/v1/admin/dashboard` *(requires `articles.create`)* — returns counts (`total_articles`, `published_articles`, `pending_review`, `total_users`, `total_categories`, `total_tags`, `pending_comments`).

### Articles & Editorial Workflow
- `GET /api/v1/admin/articles` *(requires `articles.create`)*
- `POST /api/v1/admin/articles` *(requires `articles.create`)* — creates draft article + syncs `tag_ids` + records initial revision
  ```json
  {
    "title": "নতুন সংবাদ শিরোনাম",
    "slug": "new-story-slug",
    "summary": "সংক্ষিপ্ত সারসংক্ষেপ",
    "body": "বিস্তারিত প্রতিবেদন...",
    "category_id": 1,
    "language": "bn",
    "featured_image": "/uploads/photo.jpg",
    "is_breaking": false,
    "is_featured": true,
    "tag_ids": [1, 2]
  }
  ```
- `GET /api/v1/admin/articles/{slug}` *(requires `articles.create`)* — full article with tags & revision history
- `PUT /api/v1/admin/articles/{slug}` *(requires `ArticlePolicy::update`)*
- `DELETE /api/v1/admin/articles/{slug}` *(requires `ArticlePolicy::delete`)*
- `POST /api/v1/admin/articles/{slug}/workflow` — transition workflow status (`pending_review`, `approved`, `changes_requested`, `published`, `archived`)
  ```json
  { "status": "published", "note": "Approved for front page" }
  ```

### Categories (`CategoryPolicy::manage`)
- `GET /api/v1/admin/categories`
- `POST /api/v1/admin/categories`
  ```json
  { "name": "Tech", "name_bn": "প্রযুক্তি", "slug": "tech", "sort_order": 5, "is_active": true }
  ```
- `PUT /api/v1/admin/categories/{slug}`
- `DELETE /api/v1/admin/categories/{slug}`

### Tags
- `GET /api/v1/admin/tags` *(requires `articles.create`)*
- `POST /api/v1/admin/tags` *(requires `articles.create` or `categories.manage`)*
  ```json
  { "name": "নির্বাচন ২০২৬", "slug": "election-2026" }
  ```
- `PUT /api/v1/admin/tags/{id}` *(requires `categories.manage`)*
- `DELETE /api/v1/admin/tags/{id}` *(requires `categories.manage`)*

### Videos (`CurationPolicy::manage`)
- `GET /api/v1/admin/videos`
- `POST /api/v1/admin/videos` (`title`, `title_en?`, `video_url`, `thumbnail_url`, `duration?`, `sort_order`, `is_active`)
- `PUT /api/v1/admin/videos/{id}`
- `DELETE /api/v1/admin/videos/{id}`

### Photo Galleries (`CurationPolicy::manage`)
- `GET /api/v1/admin/photos`
- `POST /api/v1/admin/photos` (`title`, `title_en?`, `image_url`, `caption?`, `photographer?`, `sort_order`, `is_active`)
- `PUT /api/v1/admin/photos/{id}`
- `DELETE /api/v1/admin/photos/{id}`

### Polls (`CurationPolicy::manage`)
- `GET /api/v1/admin/polls`
- `POST /api/v1/admin/polls` (`question`, `question_en?`, `option_a`, `option_b`, `option_c?`, `is_active`)
- `PUT /api/v1/admin/polls/{id}`
- `DELETE /api/v1/admin/polls/{id}`

### Breaking News (`BreakingNewsPolicy::manage`)
- `GET /api/v1/admin/breaking`
- `POST /api/v1/admin/breaking` (`headline`, `article_id?`, `priority`, `is_active`)
- `PUT /api/v1/admin/breaking/{id}`
- `DELETE /api/v1/admin/breaking/{id}`

### Ads Manager (`AdPolicy::manage`)
- `GET /api/v1/admin/ads`
- `POST /api/v1/admin/ads`
  ```json
  {
    "title": "Header Promo",
    "advertiser": "Acme Corp",
    "placement": "header_leaderboard",
    "ad_type": "html",
    "html_code": "<div class=\"ad\">Promo</div><script>console.log('ad loaded');</script>",
    "starts_at": "2026-12-16T00:00:00Z",
    "ends_at": "2026-12-31T23:59:59Z",
    "priority": 10,
    "is_active": true
  }
  ```
- `PUT /api/v1/admin/ads/{id}`
- `DELETE /api/v1/admin/ads/{id}`

### Menu Builder (`CurationPolicy::manage`)
- `GET /api/v1/admin/menus`
- `POST /api/v1/admin/menus` (`location`, `label_bn`, `label_en`, `url`, `sort_order`, `is_active`)
- `POST /api/v1/admin/menus/reorder` (`{ "ids": [3, 1, 2] }`)
- `PUT /api/v1/admin/menus/{id}`
- `DELETE /api/v1/admin/menus/{id}`

### Comments Moderation (`articles.review`)
- `GET /api/v1/admin/comments`
- `PUT /api/v1/admin/comments/{id}` (`{ "status": "approved" }` or `"rejected"`)
- `DELETE /api/v1/admin/comments/{id}`

### Users & Creating Admin / Staff Accounts (`UserPolicy::manage`)
- `GET /api/v1/admin/users` — list all users with their roles
- `POST /api/v1/admin/users` — **create a new Admin, Editor, Reporter, or Staff user via API**
  ```json
  {
    "name": "New Managing Editor",
    "email": "editor2@bartayan.news",
    "password": "StrongPassword123!",
    "designation": "Managing Editor",
    "bio": "Covers national politics and policy.",
    "role_ids": [1, 2]
  }
  ```
  *(Supports either `role_ids: [1, 2]` or a single `role_id: 1`.)*
- `PUT /api/v1/admin/users/{id}` — update name, designation, bio, `is_active`, and roles (`role_ids` / `role_id`)
- `GET /api/v1/admin/roles` *(requires `RolePolicy::manage`)* — list all RBAC roles & permissions

### Site Settings (`SettingPolicy::manage`)
- `GET /api/v1/admin/settings`
- `PUT /api/v1/admin/settings`
  ```json
  {
    "default_locale": "bn",
    "enabled_locales": "bn,en",
    "site_name_bn": "বার্তায়ন নিউজ",
    "site_name_en": "Bartayan News",
    "tagline_bn": "সত্য ও ন্যায়ের পথে প্রতিদিন",
    "tagline_en": "Truth & Integrity Every Day",
    "site_description_bn": "বার্তায়ন নিউজ · প্রগতিশীল ও নির্ভীক সাংবাদিকতা",
    "site_description_en": "Independent & Fearless Journalism",
    "site_logo": "/uploads/logo.png",
    "site_favicon": "/uploads/favicon.png",
    "contact_email": "newsroom@bartayan.news",
    "copyright_text": "© 2026 Bartayan News",
    "comments_require_approval": false
  }
  ```

### Homepage Curation (`CurationPolicy::manage`)
- `GET /api/v1/admin/curation`
- `PUT /api/v1/admin/curation`
  ```json
  {
    "lead_article_id": 12,
    "secondary_article_ids": [13, 14, 15, 16]
  }
  ```

---

## 5. Quick `curl` Example: Login & Create an Admin User

```bash
# 1. Login as Super Admin to get Bearer token
TOKEN=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@prothomnews.test","password":"password","device_name":"cli"}' \
  | jq -r '.token')

# 2. Create a new Admin / Editor user via API
curl -s -X POST http://localhost:8000/api/v1/admin/users \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "API Admin",
    "email": "api-admin@bartayan.news",
    "password": "Password123!",
    "designation": "Managing Editor",
    "role_ids": [1]
  }' | jq .
```
