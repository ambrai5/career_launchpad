/* Career Launchpad: read the text out of a resume file, in the browser.
 * PDF uses the copy of PDF.js in assets/vendor/pdfjs. Word (.docx) is unzipped with the browser's own
 * DecompressionStream. Nothing is uploaded anywhere.
 */
(function () {
  "use strict";

  const MAX_BYTES = 10 * 1024 * 1024;
  const base = (document.currentScript && document.currentScript.src) ? new URL(".", document.currentScript.src).href : "assets/";

  function kind(file) {
    const n = (file.name || "").toLowerCase();
    if (n.endsWith(".pdf") || file.type === "application/pdf") return "pdf";
    if (n.endsWith(".docx")) return "docx";
    if (n.endsWith(".doc")) return "doc";
    if (/\.(txt|md|markdown|text|rtf)$/.test(n) || (file.type || "").startsWith("text/")) return "text";
    return "unknown";
  }

  function tidy(text) {
    return text.replace(/\r\n?/g, "\n").replace(/[ \t\u00a0]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/[ \t\u00a0]{2,}/g, " ").trim();
  }

  /* ---------- PDF ---------- */
  let pdfjsPromise = null;
  function loadPdfjs() {
    if (!pdfjsPromise) {
      pdfjsPromise = import(base + "vendor/pdfjs/pdf.min.mjs").then(lib => {
        lib.GlobalWorkerOptions.workerSrc = base + "vendor/pdfjs/pdf.worker.min.mjs";
        return lib;
      });
    }
    return pdfjsPromise;
  }
  async function readPdf(buf) {
    const lib = await loadPdfjs();
    // isEvalSupported false: never compile font code with eval (hardening against crafted PDFs).
    const doc = await lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, disableFontFace: true, useSystemFonts: false, enableXfa: false }).promise;
    const pages = [];
    for (let i = 1; i <= Math.min(doc.numPages, 30); i++) {
      const page = await doc.getPage(i);
      const tc = await page.getTextContent();
      let line = "", out = "";
      for (const it of tc.items) {
        if (typeof it.str !== "string") continue;
        line += it.str;
        if (it.hasEOL) { out += line + "\n"; line = ""; }
      }
      pages.push(out + line);
    }
    await doc.destroy();
    return tidy(pages.join("\n\n"));
  }

  /* ---------- Word (.docx) ---------- */
  async function inflateRaw(bytes) {
    const ds = new DecompressionStream("deflate-raw");
    const stream = new Blob([bytes]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  async function unzipEntry(buf, wanted) {
    const v = new DataView(buf);
    // Find the end-of-central-directory record.
    let eocd = -1;
    for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) {
      if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error("not a zip");
    const count = v.getUint16(eocd + 10, true);
    let p = v.getUint32(eocd + 16, true);
    const dec = new TextDecoder();
    for (let n = 0; n < count; n++) {
      if (v.getUint32(p, true) !== 0x02014b50) throw new Error("bad zip");
      const method = v.getUint16(p + 10, true);
      const csize = v.getUint32(p + 20, true);
      const nameLen = v.getUint16(p + 28, true), extraLen = v.getUint16(p + 30, true), commentLen = v.getUint16(p + 32, true);
      const local = v.getUint32(p + 42, true);
      const name = dec.decode(new Uint8Array(buf, p + 46, nameLen));
      if (name === wanted) {
        const lNameLen = v.getUint16(local + 26, true), lExtraLen = v.getUint16(local + 28, true);
        const start = local + 30 + lNameLen + lExtraLen;
        const data = new Uint8Array(buf, start, csize);
        if (method === 0) return data;
        if (method === 8) return inflateRaw(data);
        throw new Error("unsupported compression");
      }
      p += 46 + nameLen + extraLen + commentLen;
    }
    return null;
  }
  function docxXmlToText(xml) {
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    const out = [];
    const paras = doc.getElementsByTagName("w:p");
    for (const p of Array.from(paras)) {
      let s = "";
      const walk = node => {
        for (const c of Array.from(node.childNodes)) {
          if (c.nodeType !== 1) continue;
          const t = c.nodeName;
          if (t === "w:t") s += c.textContent;
          else if (t === "w:tab") s += "\t";
          else if (t === "w:br" || t === "w:cr") s += "\n";
          else if (t !== "w:p") walk(c); // nested paragraphs (text boxes) are visited on their own
        }
      };
      walk(p);
      const isList = p.getElementsByTagName("w:numPr").length > 0;
      out.push((isList && s.trim() ? "- " : "") + s);
    }
    return out.join("\n");
  }
  async function readDocx(buf) {
    const bytes = await unzipEntry(buf, "word/document.xml");
    if (!bytes) throw new Error("no document.xml");
    return tidy(docxXmlToText(new TextDecoder().decode(bytes)));
  }

  /* ---------- Public ---------- */
  async function readFile(file) {
    if (file.size > MAX_BYTES) throw new Error("That file is over 10 MB, which is too big for a resume.");
    const k = kind(file);
    if (k === "doc") throw new Error("Older Word files (.doc) can't be read here. In Word, use File > Save As and choose .docx or PDF.");
    if (k === "unknown") throw new Error("Upload a PDF, a Word file (.docx) or a text file.");
    const buf = await file.arrayBuffer();
    let text;
    try {
      if (k === "pdf") text = await readPdf(buf);
      else if (k === "docx") text = await readDocx(buf);
      else text = tidy(new TextDecoder().decode(buf));
    } catch (e) {
      console.warn(e);
      throw new Error(k === "pdf" ? "That PDF couldn't be read. Try saving it again from Word or Google Docs, or upload the .docx." : "That file couldn't be read. Try saving it again as .docx or PDF.");
    }
    if (!text || text.replace(/\s/g, "").length < 40) {
      throw new Error(k === "pdf" ? "No text was found in that PDF. It may be a scanned picture. Upload the Word or Google Docs version instead." : "No text was found in that file.");
    }
    return { name: file.name, kind: k, text: text.slice(0, 60000) };
  }

  window.ResumeReader = { readFile, _docxXmlToText: docxXmlToText, _unzipEntry: unzipEntry, _tidy: tidy };
})();
