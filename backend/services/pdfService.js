/**
 * @file pdfService.js
 * @description Generate official "Certified Copy" PDFs with Section 65B certificate
 * using Puppeteer for government-grade document generation.
 */
const puppeteer = require('puppeteer');

/**
 * Generate a Title Deed PDF with official government styling
 * @param {Object} property - Property document from MongoDB
 * @returns {Promise<Buffer>} - PDF buffer
 */
exports.generateTitleDeed = async (property) => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const page = await browser.newPage();

  const generatedAt = new Date().toISOString();
  const formattedDate = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  // Government-styled HTML template
  const html = `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <style>
          @page {
            size: A4;
            margin: 20mm;
          }
          body {
            font-family: 'Times New Roman', serif;
            padding: 40px;
            line-height: 1.6;
            color: #1a1a1a;
            background: #fff;
          }
          .header {
            text-align: center;
            border-bottom: 3px double #003366;
            padding-bottom: 20px;
            margin-bottom: 30px;
          }
          .header h1 {
            color: #003366;
            margin: 0;
            font-size: 24px;
            font-weight: bold;
            letter-spacing: 2px;
          }
          .header h2 {
            color: #444;
            margin: 10px 0 0;
            font-size: 18px;
            font-weight: normal;
          }
          .header h3 {
            color: #666;
            margin: 5px 0 0;
            font-size: 14px;
            font-weight: normal;
          }
          .emblem {
            width: 80px;
            height: 80px;
            margin: 0 auto 15px;
            border: 2px solid #003366;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 10px;
            color: #003366;
            font-weight: bold;
          }
          .seal {
            position: absolute;
            top: 100px;
            right: 50px;
            width: 100px;
            height: 100px;
            border: 2px solid #cc0000;
            border-radius: 50%;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            font-size: 9px;
            color: #cc0000;
            text-align: center;
            font-weight: bold;
            background: rgba(255,255,255,0.9);
          }
          .seal .date {
            font-size: 7px;
            margin-top: 5px;
          }
          .title {
            text-align: center;
            font-size: 20px;
            color: #003366;
            margin: 30px 0;
            font-weight: bold;
            text-decoration: underline;
          }
          .content {
            margin: 20px 0;
          }
          .content table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
          }
          .content th, .content td {
            border: 1px solid #ccc;
            padding: 10px 15px;
            text-align: left;
          }
          .content th {
            background: #f5f5f5;
            font-weight: bold;
            width: 35%;
            color: #003366;
          }
          .status-clear {
            color: #228B22;
            font-weight: bold;
          }
          .status-encumbered {
            color: #cc0000;
            font-weight: bold;
          }
          .cert {
            background: #f9f9f9;
            border: 2px solid #003366;
            padding: 20px;
            margin-top: 40px;
            page-break-inside: avoid;
          }
          .cert h4 {
            color: #003366;
            margin: 0 0 15px;
            font-size: 14px;
            text-align: center;
            border-bottom: 1px solid #003366;
            padding-bottom: 10px;
          }
          .cert-content {
            font-family: 'Courier New', monospace;
            font-size: 11px;
            line-height: 1.4;
          }
          .cert-content p {
            margin: 5px 0;
          }
          .cert-content .hash {
            word-break: break-all;
            background: #eee;
            padding: 5px;
            border-radius: 3px;
          }
          .cert-json {
            background: #f0f0f0;
            padding: 10px;
            border-radius: 4px;
            margin-top: 15px;
            font-size: 9px;
            white-space: pre-wrap;
            word-break: break-word;
            max-height: 200px;
            overflow: hidden;
          }
          .blockchain-info {
            margin-top: 20px;
            padding: 15px;
            background: #e8f4f8;
            border-left: 4px solid #003366;
          }
          .blockchain-info h5 {
            margin: 0 0 10px;
            color: #003366;
          }
          .blockchain-info p {
            margin: 5px 0;
            font-family: monospace;
            font-size: 11px;
          }
          .footer {
            margin-top: 50px;
            border-top: 1px solid #ccc;
            padding-top: 20px;
            font-size: 10px;
            color: #666;
            text-align: center;
          }
          .signature-block {
            margin-top: 40px;
            display: flex;
            justify-content: space-between;
          }
          .signature-box {
            width: 45%;
            text-align: center;
          }
          .signature-line {
            border-top: 1px solid #333;
            margin-top: 50px;
            padding-top: 5px;
          }
        </style>
      </head>
      <body>
        <div class="seal">
          OFFICIAL<br>SEAL
          <div class="date">${formattedDate}</div>
        </div>

        <div class="header">
          <div class="emblem">भारत<br>INDIA</div>
          <h1>NATIONAL LAND REGISTRY</h1>
          <h2>Government of India</h2>
          <h3>Department of Land Resources</h3>
        </div>

        <div class="title">CERTIFICATE OF TITLE</div>

        <div class="content">
          <p>This is to certify that the following property is registered in the National Land Registry 
          and the ownership details are as recorded below:</p>

          <table>
            <tr>
              <th>Parcel ID</th>
              <td><strong>${property.parcelId}</strong></td>
            </tr>
            <tr>
              <th>Owner</th>
              <td>${property.ownerEmail}</td>
            </tr>
            <tr>
              <th>Owner Wallet Address</th>
              <td style="font-family: monospace; font-size: 11px;">${property.ownerWallet}</td>
            </tr>
            <tr>
              <th>Location</th>
              <td>${property.location || 'N/A'}</td>
            </tr>
            <tr>
              <th>District</th>
              <td>${property.district || 'N/A'}</td>
            </tr>
            <tr>
              <th>State</th>
              <td>${property.state || 'N/A'}</td>
            </tr>
            <tr>
              <th>Area</th>
              <td>${property.area || 'N/A'}</td>
            </tr>
            <tr>
              <th>Title Status</th>
              <td class="${property.encumbered ? 'status-encumbered' : 'status-clear'}">
                ${property.encumbered ? 'ENCUMBERED' : 'Clear Title'}
                ${property.encumbered && property.bankRef ? ` (Ref: ${property.bankRef})` : ''}
              </td>
            </tr>
            <tr>
              <th>Registration Date</th>
              <td>${new Date(property.createdAt).toLocaleDateString('en-IN', { 
                day: '2-digit', month: 'long', year: 'numeric' 
              })}</td>
            </tr>
          </table>

          <div class="blockchain-info">
            <h5>🔗 Blockchain Verification</h5>
            <p><strong>Transaction Hash:</strong> ${property.txHash || 'N/A'}</p>
            <p><strong>Block Number:</strong> ${property.blockNumber || 'N/A'}</p>
            <p><strong>Document Hash (SHA-256):</strong> ${property.docHash}</p>
          </div>
        </div>

        ${property.section65bCert ? `
        <div class="cert">
          <h4>📜 SECTION 65B ELECTRONIC EVIDENTIARY CERTIFICATE</h4>
          <p style="text-align: center; font-size: 11px; color: #666; margin-bottom: 15px;">
            (As per Indian Evidence Act, 1872 - Admissibility of Electronic Records)
          </p>
          <div class="cert-content">
            <p><strong>Document Hash (SHA-256):</strong></p>
            <p class="hash">${property.docHash}</p>
            <p><strong>Certificate Generated:</strong> ${generatedAt}</p>
            <p><strong>Created By:</strong> ${property.createdBy || 'System'}</p>
            <p><strong>Signature:</strong></p>
            <p class="hash" style="font-size: 8px;">${property.section65bSignature || 'N/A'}</p>
            <div class="cert-json">${JSON.stringify(property.section65bCert, null, 2)}</div>
          </div>
        </div>
        ` : '<p style="color: #999; text-align: center; margin-top: 30px;"><em>No Section 65B certificate on file</em></p>'}

        <div class="signature-block">
          <div class="signature-box">
            <div class="signature-line">
              <strong>Registrar Signature</strong><br>
              <small>${property.createdBy || 'Authorized Signatory'}</small>
            </div>
          </div>
          <div class="signature-box">
            <div class="signature-line">
              <strong>Official Seal</strong><br>
              <small>National Land Registry</small>
            </div>
          </div>
        </div>

        <div class="footer">
          <p>This document is computer-generated and is valid without physical signature when verified against the blockchain hash.</p>
          <p>For verification, visit the National Land Registry portal and enter the Parcel ID or Transaction Hash.</p>
          <p><strong>Generated:</strong> ${generatedAt}</p>
        </div>
      </body>
    </html>
  `;

  await page.setContent(html, { waitUntil: 'networkidle0' });
  
  const pdfBuffer = await page.pdf({
    format: 'A4',
    printBackground: true,
    margin: {
      top: '10mm',
      bottom: '10mm',
      left: '10mm',
      right: '10mm',
    },
  });

  await browser.close();
  return pdfBuffer;
};

/**
 * Generate a simple receipt PDF for transfer completion
 * @param {Object} transfer - Transfer document
 * @param {Object} property - Property document
 * @returns {Promise<Buffer>}
 */
exports.generateTransferReceipt = async (transfer, property) => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const page = await browser.newPage();

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; padding: 40px; }
          .header { text-align: center; border-bottom: 2px solid #003366; margin-bottom: 30px; padding-bottom: 20px; }
          .header h1 { color: #003366; margin: 0; }
          .content { margin: 20px 0; }
          .row { display: flex; margin: 10px 0; }
          .label { font-weight: bold; width: 200px; }
          .footer { margin-top: 40px; text-align: center; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Transfer Receipt</h1>
          <p>National Land Registry</p>
        </div>
        <div class="content">
          <div class="row"><span class="label">Parcel ID:</span> ${transfer.parcelId}</div>
          <div class="row"><span class="label">From:</span> ${transfer.fromEmail}</div>
          <div class="row"><span class="label">To:</span> ${transfer.toEmail}</div>
          <div class="row"><span class="label">Transfer Date:</span> ${new Date(transfer.updatedAt).toLocaleDateString('en-IN')}</div>
          <div class="row"><span class="label">Transaction Hash:</span> <span style="font-family: monospace; font-size: 10px;">${transfer.txHash || 'N/A'}</span></div>
          <div class="row"><span class="label">Status:</span> ${transfer.status.toUpperCase()}</div>
        </div>
        <div class="footer">
          <p>This receipt confirms the successful transfer of property ownership.</p>
          <p>Generated: ${new Date().toISOString()}</p>
        </div>
      </body>
    </html>
  `;

  await page.setContent(html, { waitUntil: 'networkidle0' });
  const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true });
  await browser.close();
  return pdfBuffer;
};
