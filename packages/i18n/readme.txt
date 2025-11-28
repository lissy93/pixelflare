Pixelflare i18n package
=======================
This package stores all user-facing strings/text used throughout the app
And includes additional language files, for localization, with Paraglide


Updating translations:
1. Make any additions / changes in the JSON files in the `locales` directory
2. Run the check scripts (see below) to ensure everything is kosher
3. For the changes to take effect, Paraglide needs to compile the output into usable code
  - This happens automatically during the app's build process
  - But you can also run `npm run build` manually with paraglide cli


Adding new languages:
1. Create a new JSON file in the `locales` directory named the lang code
2. In languages.ts, add a new entry to the `languages` array with
  - A code (matching the filename)
  - The English name
  - The local name
  - A flag emoji
  - And the country code


Scripts:
- `check:hardcoded`    - Scans the codebase for hardcoded strings that should be extracted
- `check:invalid-keys` - Checks frontend isn't using any invalid or non-existent i18n keys
- `check:unused-keys`  - Identifies i18n keys defined here, but not used anywhere in the app
- `check:missing-translations` - Detects English values, not yet translated in other languages
- `check:stats`        - Prints a summary of all checks and stats about translation progress


Naming conventions:
- Language codes should be BCP 47 language tag
  - e.g. `fr.json` for French
- Translation keys should start with the component/page, then a descriptive name
  - e.g. `favourites_emptyTitle`
- Keys should begin with lowercase, and use camelCase for multi-word keys
  - e.g., `search_noResultsMessage`


Directory structure:
- `locales/` - Contains actual JSON files for each supported language
- `scripts/` - Contains scripts for managing and checking translations
- `project.inlang/settings.json` - Configuration file for Paraglide
- `src/languages.ts` - Defines list of languages and their metadata
- `src/paraglide` - The compiled output, ready for use in the frontend app


Running checks:
Translation checks are included in the project's overall check process,
and therefore must pass before new code can be merged or deployed

To check that everything is all good, and passing, run `npm run check`
and ensure you don't get a zero exit code (`echo $?` should return `0`)
This will also show a summary of any issues, and next steps to fix them

