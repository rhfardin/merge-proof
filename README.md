# Merge Proof

Preview personalized subjects and preheaders across your audience and find missing fields before sending.

**[Download the offline app](https://github.com/rhfardin/merge-proof/releases/latest/download/merge-proof.html)** · [Sample CSV](example.csv) · [Other email tools](https://github.com/rhfardin/open-source-projects)

Open the downloaded HTML file in a modern desktop browser and select **Load example**. You can also clone the repository and open `index.html` alongside its scripts. No account, server or package installation required.

## Try the example

```csv
contact,first,plan
c1,Ana,Starter
c2,,Pro
c3,Sam,
```

The first result is **ready**. Use {{field}} or {{field|fallback}}. Supply contact plus any template columns. Rendered values stay plain text.

## Read the report

Header names are case insensitive. A blank cell or absent column uses its fallback if supplied. A missing value without a fallback, an empty subject, a nested token or a line break in the result requires review. The character count uses Unicode code points.

This models a small placeholder language. It does not execute platform expressions, HTML or nested replacements. Example command `node cli.cjs people.csv "subject=Hi {{first|friend}}" "preview={{plan}} news"`.

## Automate a run

Use Node.js 22 or later. The command reads a UTF-8 CSV file or `-` for standard input. Results go to standard output. Invalid input exits with code 2. Review decisions are data and exit successfully.

```sh
node cli.cjs example.csv > report.csv
node cli.cjs --demo --json
node --test
```

Options and defaults

- `subject=Hello {{first|there}}` for subject template
- `preview=Your {{plan}} update` for preview template

Use comma-separated UTF-8 text with unique headers. Surround cells containing commas or line breaks with double quotes and double any quotes within them. Outer whitespace is trimmed. Browser imports are limited to 12 MB and preview 100 results. CSV downloads prefix formula-like text with an apostrophe. Use JSON for unescaped values.

Data stays in memory in the browser. Keep exports private. Work on copies and review decisions before changing a live campaign. This initial release has been tested with synthetic examples.

## Development

Edit `engine.js` for the shared calculation and `app.js` for the browser controls. Run `node build.cjs` to generate the standalone HTML. See [contribution guidelines](CONTRIBUTING.md). MIT licensed.
