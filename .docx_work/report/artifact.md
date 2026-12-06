# Template contract: November 2026 report

## Reference and evidence

- Reference: `C:\DATA\mansatas-app\Laporan_Bulanan_Oktober_2026_MANSATAS.docx`
- SHA-256: `269f61b6bfa7c7c5093097437946855ab7c931ffd01b777b513b62ce8de00a39`
- Page count: 9 pages in Word status bar; portrait US Letter, one section.
- Visual evidence: opened in Microsoft Word at 100% on 2026-12-01; cover, body, tables, appendix, and closing-page patterns reviewed. Packaged LibreOffice renderer is unavailable, so final visual QA will use Word.
- Source audits: one inline Kemenag logo with alt text; one section; no Word fields, footnotes, endnotes, or content controls; no accessibility-audit findings.

## Page and style system

- 8.50 × 11.00 in; margins L/R 1.00 in and T/B 0.75 in; portrait; no first-page header/footer variant.
- Calibri 10.5 pt body, dark gray `#20252B`, 6 pt after; Heading 1 16 pt blue `#2E74B5`; Heading 2 12.5 pt blue; title 26 pt navy `#17365D`.
- Tables use the existing Table Grid styling, blue header fill `#2E74B5`, white header text, and pale alternating body fills.
- Recurring header: “LAPORAN BULANAN | MANSATAS App”. Footer contains reporting period and Git cutoff.
- Page patterns: cover; executive summary and metadata; area/activity tables (continued headers); impact and budget tables; Git appendix; close/signature.

## Editable slots and package preservation

- `word/document.xml`: cover month, report title/summary, metadata, area and activity rows, impact bullets, financial narratives, appendix title/introduction/rows, next steps, and signature date.
- `word/footer1.xml`: month and Git cutoff only.
- `docProps/core.xml`: title, subject, author, and modified timestamp.
- Preserve all other package parts, styles, numbering, relationships, image and header structure byte-for-byte. Use the existing first data row to clone table formatting when expanding rows.
- Preserve monthly allocation values and identify them as internal service allocation, not fabricated vendor transactions or receipts.
- The Git appendix may split one commit into several file/area details. The short hash repeats and the report must separately state the true unique commit count.

## Package-part inventory

| Part | Bytes | SHA-256 |
|---|---:|---|
| `[Content_Types].xml` | 2146 | `43eecf2b4a725ba4af4376943e06ebda9022875e6bd4d64ff453b3960d383ef9` |
| `_rels/.rels` | 589 | `a76c44cf6b278166bfc93edce0a98846be30e584462153ba97fa683469ff5916` |
| `customXml/_rels/item1.xml.rels` | 295 | `1ca6c9a64edcebe24ee703a54403611b322d96da33371779e742d2d3f7ed7a6c` |
| `customXml/item1.xml` | 260 | `fd38bf9d14299ec0909557ff8b08b38816a6860d488f11a7c53dc63eb13ee44f` |
| `customXml/itemProps1.xml` | 341 | `4c998dc0bc6eb6f38ecc20856255fff6891d5b6345a7260698c53063da4bc5f2` |
| `docProps/app.xml` | 829 | `2c4ee9642538e9d7d9012b0a25284a4727645be58d0a305a1c744b9a5d71e9cf` |
| `docProps/core.xml` | 954 | `d7dd65eb3254cfb595f72d6261a3811a87e4fdaf9ab1aa948d39f3636d57ac37` |
| `word/_rels/document.xml.rels` | 1746 | `3222eeba48c0abf8859bba38913ca1139c33fb873c0cb9a905176defcec8f1e3` |
| `word/document.xml` | 424190 | `c8460b7201271e91aadf7cbaacc549c723eb704b6efea0dbb5dbdba5f3caf87a` |
| `word/endnotes.xml` | 3152 | `40c51c263577995b9c16007db7552bb90ef7ec5486de6d16af03a9d999048f55` |
| `word/fontTable.xml` | 3193 | `8347ec3f1e125775e039d64c2c597b3435ef991c6bd9984da27ccccb9e677f51` |
| `word/footer1.xml` | 3219 | `22c7a80e69f9f34f1b2f2a79ade20919fecacd4ec7964c6979db490388dc7c3b` |
| `word/footnotes.xml` | 3158 | `79327e5f31e6282692893946cc5fde7c52d05fe7daf4a230716ed15badcfba64` |
| `word/header1.xml` | 3028 | `33608fc56744de6ab5a910992261b5f322f7699e823a857943a459ce72b5628c` |
| `word/media/image1.png` | 133652 | `f9b3eec16f2d79ce987f470fbe3c4dbdc288d645f25d0fd0eb1f7b2f7186e82b` |
| `word/numbering.xml` | 7477 | `deffb2e13a4365b60fe951622a1d35937f5f71733b5016d3baf1e0a322418ddd` |
| `word/settings.xml` | 3623 | `c658f4d924461b91b9a8c20751921f8ce080cea34e3869880d44e80bc978adae` |
| `word/styles.xml` | 345148 | `634586ac190cddde887dc3949f8949bd9421ecafeb0bfb477f21487b0a5cd95f` |
| `word/theme/theme1.xml` | 7643 | `b2295d3198893d2c03f5e584c749a15751b798aefdcd9bee2889f13903d68cb2` |
| `word/webSettings.xml` | 1046 | `ee07406206c299bd15efc79295c9a223911089ff30b81b89c17dd93064d33d58` |
