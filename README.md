# Walmart Gift Concierge

A case-competition prototype for finding a gift through chat. Set a budget and deadline, explore gift trends, browse recipient profiles, and save a gift idea or add a recommendation to the demo cart.

## Run it

Extract the ZIP and open **index.html** in a current browser. Keep the folder structure intact. For a single-file submission or an offline presentation, open **standalone/Gift_Concierge_Prototype.html** instead. Both versions use the same code and fixtures.

The project runs entirely in the browser with native HTML, CSS, and JavaScript. It needs no installation, build command, server, API key, trained model, or external database. Some browsers restrict persistent storage for locally opened files. The app keeps the session usable if local storage is unavailable.

## Files to commit

| Path | Purpose |
|---|---|
| `index.html` | Main entry point for the chat and drawers. |
| `assets/styles.css` | Responsive layout, styling, and Walmart-inspired color palette. |
| `data/demo-data.js` | Runtime seed data for the product catalog, simulated fulfillment and trends, and fictional sample profiles. |
| `data/demo-data.json` | Machine-readable export of the same seed records for submission and review. |
| `src/concierge.js` | Chat parsing, filtering, ranking, bundle selection, profile memory, cart behavior, and calendar export. |
| `standalone/Gift_Concierge_Prototype.html` | Exact self-contained version of the working presentation demo. |
| `README.md`, `.gitignore`, `.nojekyll` | Instructions, local file exclusions, and static Pages publishing configuration. |

## Put it on GitHub

Create an empty repository on GitHub. Leave its initial README and configuration unchecked because these files are included. Open a terminal in the extracted folder, where this README and `index.html` sit. Substitute your repository's actual HTTPS URL.

```sh
git init -b main
git add .
git commit -m "Add Gift Concierge prototype"
git remote add origin https://github.com/YOUR-ACCOUNT/YOUR-REPOSITORY.git
git push -u origin main
```

If you already cloned a repository, copy these files into the clone, then commit and push from there. To publish the demo where your repository settings permit it, use **Settings → Pages → Build and deployment → Deploy from a branch**, then select **main** and **/(root)**. GitHub shows the resulting link in Pages settings. [GitHub Docs on pushing local code](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github) · [GitHub Pages publishing settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Data and storage

The hand-authored catalog has 15 product entries and one fictional reference gift outside the demo assortment. The fulfillment fixtures cover ZIP codes 94704 and 94612. There are three simulated trend series and two fictional sample profiles, Maya and Steven. Prices, inventory, store locations, distances, delivery estimates, and trend values are illustrative. Maya's example birthday is set to eight days after the demo opens.

The program reads `data/demo-data.js` directly. The JSON file is an export of the same seed records. Product prices use integer US cents. Fulfillment `eta` is a simulated number of days, and `pickup` lists eligible demo store IDs.

The browser's `walmart-gift-concierge-v1` local storage key stores user-created or edited profiles, saved gift ideas, gifts already given, and reminder preferences. The conversation and cart use in-memory session state. Browser data belongs to the viewer's browser and is not part of this repository.

## Underlying recommendation logic

The engine uses deterministic JavaScript rules. There are no model weights or inference API calls. The BoardGameGeek extract discussed during planning was a potential enrichment source. This version uses only the included hand-authored demo data.

1. Parse supported chat phrases for gift preferences and constraints. Ask for details that are missing.
2. Filter for modeled price with fees, deadline, delivery or pickup, applicable player counts, known dislikes, and past gifts.
3. Score remaining products by preference overlap, similarity to a reference gift, and simulated trend momentum. Report reasons from the matched catalog attributes.
4. When asked for a bundle, enumerate game, snack, and optional wrapping combinations. Require a feasible shared fulfillment option within budget and by the deadline.
5. Route commands to the cart or a friend's saved ideas. If “this gift” could refer to several gifts, ask for the product name or option number.

## Quick demo

1. Select **Try Maya's demo** and enter **$35**, **Tomorrow**, **94704**, and **Either pickup or delivery**.
2. Type **Something cheaper** or open **Gift Radar** to explore the trend cards.
3. Choose a recommendation to preview, or type **Add the first one to my cart**. Open the Cart drawer.
4. Type **Add this gift to my friend Maya**, then **Show me Maya's profile** to confirm the saved idea.
5. Type **Upcoming occasions** to view reminders and export a calendar event.

The cart is an interactive prototype. A production deployment would require authorized Walmart catalog, inventory, fulfillment and checkout interfaces.
