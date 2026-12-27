# Spec Delta

## MODIFIED Requirements

### Requirement: Users can find communities and content
The client MUST preserve the existing search and discovery workflows for posts, comments, people, communities, and instances, and SHALL expose the backend full-text sort and time filters and matching hints on the search page.

#### Scenario: Search by type and filters
- **WHEN** a user submits a search with a selected type, sort, scope, or query parameter
- **THEN** the results reflect those selections and remain addressable by the resulting URL

#### Scenario: Default search order is relevance
- **WHEN** a user searches without choosing a sort
- **THEN** the client sends no sort value, shows relevance as the selected order, and displays results in the order returned by the backend

#### Scenario: Sort options follow the result type
- **WHEN** a user selects a result type
- **THEN** `all` and `posts` offer relevance, new, old, top, hot, and active, `comments` offers relevance, new, old, top, and hot, `communities` offers relevance, new, old, hot, and active, and `users` and `multi_communities` offer relevance, new, and old

#### Scenario: Unsupported sort resets to relevance
- **WHEN** a user switches to a result type that does not support the current sort
- **THEN** the client removes the sort from the URL and returns to relevance

#### Scenario: Choose an explicit sort
- **WHEN** a user selects a sort other than relevance
- **THEN** the client sends that sort to the search endpoint, stores it in the URL, resets the page cursor, and shows the returned order after reload

#### Scenario: Filter search results by time range
- **WHEN** a user selects a time range for a result type other than users
- **THEN** the client sends the matching time range in seconds with the search request and keeps the range in the URL

#### Scenario: All-time search omits the time range
- **WHEN** a user selects the all-time range or has no time filter set
- **THEN** the client sends no time range value with the search request

#### Scenario: Search hints describe full-text matching
- **WHEN** a user opens the search page
- **THEN** the page explains that query words match in any order, CJK text is segmented, case and character width are ignored, title matches rank above body matches, and the URL-only option matches an exact post URL

#### Scenario: Resolve a remote object
- **WHEN** a user submits an external Lemmy object URL through the remote interaction flow
- **THEN** the client displays the resolved object or the existing not-found or request error state
