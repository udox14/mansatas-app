# Template contract: December 2026 proposal

## Reference and evidence

- Reference: `C:\DATA\mansatas-app\Proposal_Pengajuan_Anggaran_November_2026_MANSATAS.docx`
- SHA-256: `3572c636aec5d0314aff9fc8dadf29cb258e758d1cfc1a3d7f26dc947f5b8978`
- Page count: 5 pages in Word status bar; A4 portrait, one section.
- Visual evidence: opened in Microsoft Word at 100% on 2026-12-01; cover, proposal body, scope/budget-table patterns, and signature block reviewed. Packaged LibreOffice renderer is unavailable, so final visual QA will use Word.
- Source audits: one inline Kemenag logo with alt text; one section; no Word fields, notes, or content controls; no accessibility-audit findings.

## Page and style system

- A4 8.27 × 11.69 in; margins L/R 1.00 in and T/B 0.75 in; portrait; no first-page header/footer variant.
- Calibri 10.5 pt body, dark gray `#20252B`, 6 pt after; Heading 1 16 pt blue `#2E74B5`; Heading 2 12.5 pt blue; title 26 pt navy `#17365D`.
- Tables use the existing Table Grid styling, blue header fill `#2E74B5`, white header text, and pale alternating body fills.
- Page patterns: cover; proposal title/callout and metadata; scope table; monthly schedule; accountability and signature.

## Editable slots and package preservation

- `word/document.xml`: cover month, proposal period, callout, metadata, period/scope/total prose, and signature date. Remove only the two detailed allocation tables and the associated allocation subheading/paragraph per the user's request.
- `docProps/core.xml`: title, subject, author, and modified timestamp.
- Preserve page setup, cover/logo, scope table, schedule table, paragraph/table formatting, styles, numbering, relationships, and every other package part byte-for-byte.
- The proposal shows only the single requested monthly total of Rp5.220.000; do not include category/pos amounts or a detailed allocation table.

## Package-part inventory

| Part | Bytes | SHA-256 |
|---|---:|---|
| `[Content_Types].xml` | 2146 | `43eecf2b4a725ba4af4376943e06ebda9022875e6bd4d64ff453b3960d383ef9` |
| `_rels/.rels` | 589 | `a76c44cf6b278166bfc93edce0a98846be30e584462153ba97fa683469ff5916` |
| `customXml/_rels/item1.xml.rels` | 295 | `1ca6c9a64edcebe24ee703a54403611b322d96da33371779e742d2d3f7ed7a6c` |
| `customXml/item1.xml` | 260 | `fd38bf9d14299ec0909557ff8b08b38816a6860d488f11a7c53dc63eb13ee44f` |
| `customXml/itemProps1.xml` | 341 | `4c998dc0bc6eb6f38ecc20856255fff6891d5b6345a7260698c53063da4bc5f2` |
| `docProps/app.xml` | 830 | `3b1fbf3e8522d6102922a145239358a26e171ee4b789127602b4c6fd84663da3` |
| `docProps/core.xml` | 1018 | `bc331cc09b8fc513af875be52421dc8a91297c9a880c4f71867471924fcfdf1f` |
| `word/_rels/document.xml.rels` | 1746 | `3222eeba48c0abf8859bba38913ca1139c33fb873c0cb9a905176defcec8f1e3` |
| `word/document.xml` | 214209 | `2e8d1da33a0c55210c7e9f93a99a4f634034c17886c409624ef891eecc78a11a` |
| `word/endnotes.xml` | 3152 | `78e7d433186a1cbb834e01823a22c75e969e32af27104e2c84cb1a2f0585b303` |
| `word/fontTable.xml` | 3193 | `8347ec3f1e125775e039d64c2c597b3435ef991c6bd9984da27ccccb9e677f51` |
| `word/footer1.xml` | 2846 | `b6f5a8f4d19d1c25ba6e0305d1b317a3661f364a928889ddbad13e5ebb11319e` |
| `word/footnotes.xml` | 3158 | `2a87d5f0572a1cc55b5055aef84f550f85c8b63b544262fc203fde7ef1706e0c` |
| `word/header1.xml` | 2786 | `5c16a4618aa92d8354953d9452c227c3103a82b3dc08bc39b8135efb3b5bf80a` |
| `word/media/image1.png` | 133652 | `f9b3eec16f2d79ce987f470fbe3c4dbdc288d645f25d0fd0eb1f7b2f7186e82b` |
| `word/numbering.xml` | 7476 | `a108012c2eb760394f3c11815a66fd46d7ef005170f827a6077058a418e26fd9` |
| `word/settings.xml` | 3734 | `0ada3aff5dffa9585ee43ba85487ca88ca9fcd2145905ea332fe8e5493bb1967` |
| `word/styles.xml` | 345148 | `634586ac190cddde887dc3949f8949bd9421ecafeb0bfb477f21487b0a5cd95f` |
| `word/theme/theme1.xml` | 7643 | `b2295d3198893d2c03f5e584c749a15751b798aefdcd9bee2889f13903d68cb2` |
| `word/webSettings.xml` | 1046 | `ee07406206c299bd15efc79295c9a223911089ff30b81b89c17dd93064d33d58` |
