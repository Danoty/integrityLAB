const sample = `CASE: LAB-014
DATE: 10 December 2026
EVENT: User login successful
DEVICE: COMPUTER-LAB-03
USER: student01`;
let baseline = null;
let verification = null;
let latestInsight = '';
const $ = id => document.getElementById(id);
const config = window.FORENSIC_CONFIG || { AI_ENDPOINT: '' };

async function sha256(value) {
  if (!window.crypto?.subtle) throw new Error('SHA-256 is unavailable in this browser. Please use a current browser.');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}
function setResult(type, icon, title, message) {
  $('result').className = `result${type ? ` ${type}` : ''}`;
  $('resultSymbol').textContent = icon;
  $('resultTitle').textContent = title;
  $('resultText').textContent = message;
}
function updateSteps() {
  const changed = Boolean(baseline && $('evidenceText').value !== baseline.content);
  $('step1').className = `step${baseline ? ' done' : ' active'}`;
  $('step2').className = `step${changed ? ' done' : baseline && !verification ? ' active' : ''}`;
  $('step3').className = `step${verification ? ' done' : changed ? ' active' : ''}`;
}
function toast(text) {
  const t = $('toast'); t.textContent = text; t.classList.add('show'); clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 2200);
}
function localInsight() {
  if (!verification) return 'Verify the sample first.';
  if (verification.matches) return 'The SHA-256 fingerprints match. The sample contents match the baseline saved in this session. This supports that the sample has not changed since the baseline was created. It does not prove who created the file or whether it was genuine when collected. Next, preserve the original and record when and how the baseline was made.';
  return 'The SHA-256 fingerprints differ. The current sample contents do not match the saved baseline. A difference can result from any edit, even one character. This result alone does not identify who made the change or why. Next, preserve both versions and document the time, source, and handling of each.';
}
async function explainResult() {
  if (!verification) { toast('Verify the sample before asking for an explanation.'); return; }
  const button = $('aiBtn'); button.disabled = true; button.textContent = 'Preparing explanation...';
  $('aiOutput').classList.add('show'); $('aiOutput').textContent = 'Reviewing the comparison...';
  try {
    if (config.AI_ENDPOINT) {
      const response = await fetch(config.AI_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sampleText: $('evidenceText').value.slice(0,2500), baselineHash: baseline.hash, currentHash: verification.currentHash, hashesMatch: verification.matches }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || 'AI service is unavailable.');
      latestInsight = data.analysis; $('aiOutput').textContent = latestInsight; $('aiStatus').textContent = 'LIVE AI'; $('aiHint').textContent = 'Live AI explanation. The hash comparison above remains authoritative.';
    } else {
      latestInsight = localInsight(); $('aiOutput').textContent = latestInsight; $('aiStatus').textContent = 'DEMO INSIGHT'; $('aiHint').textContent = 'Built-in explanation for the public demo. A separate secure backend is needed for live AI responses.';
    }
  } catch (error) {
    latestInsight = `${localInsight()}\n\nLive AI is unavailable: ${error.message}`;
    $('aiOutput').textContent = latestInsight; $('aiStatus').textContent = 'LOCAL INSIGHT';
  } finally { button.disabled = false; button.textContent = 'Explain this result'; }
}
async function saveBaseline() {
  try {
    const content = $('evidenceText').value, hash = await sha256(content);
    baseline = { content, hash }; verification = null; latestInsight = '';
    $('baselineHash').textContent = hash; $('currentHash').textContent = 'Not checked'; $('pdfBtn').disabled = true;
    $('changeBtn').disabled = false; $('verifyBtn').disabled = false; $('aiOutput').classList.remove('show');
    setResult('ok','OK','Original fingerprint saved','The current sample is now the comparison baseline.'); updateSteps();
  } catch (error) { setResult('wait','!','Could not create fingerprint',error.message); }
}
async function verifyEvidence() {
  if (!baseline) { setResult('wait','!','Save the original first','Click Save original fingerprint before verification.'); return; }
  try {
    const currentHash = await sha256($('evidenceText').value), matches = currentHash === baseline.hash;
    verification = { currentHash, matches }; latestInsight = '';
    $('currentHash').textContent = currentHash; $('aiOutput').classList.remove('show'); $('pdfBtn').disabled = false;
    if (matches) setResult('ok','OK','Contents match the baseline','The two SHA-256 fingerprints are identical.');
    else setResult('bad','DIFF','Contents differ from the baseline','The fingerprints do not match. The sample has changed since the baseline was saved.');
    updateSteps();
  } catch (error) { setResult('wait','!','Could not verify evidence',error.message); }
}
function ascii(value) {
  return String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7e]/g,'?');
}
function wrapPdf(value, width=88) {
  const lines=[];
  for (const raw of String(value).split(/\r?\n/)) {
    let line=ascii(raw);
    if (!line) { lines.push(''); continue; }
    while (line.length>width) { let cut=line.lastIndexOf(' ',width); if(cut<30)cut=width; lines.push(line.slice(0,cut)); line=line.slice(cut).trimStart(); }
    lines.push(line);
  }
  return lines;
}
function pdfEscape(value) { return ascii(value).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)'); }
function makePdf(lines) {
  const perPage=41, groups=[]; for(let i=0;i<lines.length;i+=perPage)groups.push(lines.slice(i,i+perPage));
  const pageIds=groups.map((_,i)=>5+i*2), objects=[];
  objects[1]='<< /Type /Catalog /Pages 2 0 R >>';
  objects[2]=`<< /Type /Pages /Kids [${pageIds.map(id=>`${id} 0 R`).join(' ')}] /Count ${groups.length} >>`;
  objects[3]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
  objects[4]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>';
  groups.forEach((group,index)=>{
    const pageId=pageIds[index], contentId=pageId+1, commands=[];
    commands.push('0.03 0.09 0.15 rg 0 684 612 108 re f');
    commands.push(`BT /F2 9 Tf 0.23 0.88 0.93 rg 48 757 Td (FORENSIC LAB / EVIDENCE INTEGRITY) Tj ET`);
    commands.push(`BT /F2 17 Tf 1 1 1 rg 48 730 Td (Digital Evidence Verification Report) Tj ET`);
    commands.push(`BT /F1 9 Tf 0.74 0.83 0.89 rg 48 708 Td (Case LAB-014  |  Training simulation  |  Page ${index+1} of ${groups.length}) Tj ET`);
    let y=658;
    for(const line of group){
      if(line.startsWith('## ')){y-=4;commands.push(`BT /F2 10 Tf 0.08 0.40 0.55 rg 48 ${y} Td (${pdfEscape(line.slice(3))}) Tj ET`);y-=17;}
      else{commands.push(`BT /F1 9 Tf 0.10 0.16 0.22 rg 48 ${y} Td (${pdfEscape(line)}) Tj ET`);y-=13;}
    }
    commands.push('0.82 0.88 0.91 RG 48 42 m 564 42 l S');
    commands.push(`BT /F1 8 Tf 0.36 0.43 0.50 rg 48 28 Td (Generated by Evidence Integrity Lab. Fictional training sample only.) Tj ET`);
    const stream=commands.join('\n');
    objects[pageId]=`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`;
    objects[contentId]=`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  });
  let pdf='%PDF-1.4\n'; const offsets=[0];
  for(let id=1;id<objects.length;id++){offsets[id]=pdf.length;pdf+=`${id} 0 obj\n${objects[id]}\nendobj\n`;}
  const xref=pdf.length;pdf+=`xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for(let id=1;id<objects.length;id++)pdf+=`${String(offsets[id]).padStart(10,'0')} 00000 n \n`;
  pdf+=`trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([new TextEncoder().encode(pdf)],{type:'application/pdf'});
}
function generatePdf() {
  if(!baseline||!verification){toast('Verify the sample before generating the report.');return;}
  const reportLines=[
    '## REPORT DETAILS',
    `Generated: ${new Date().toLocaleString()}`,
    'Case reference: LAB-014',
    'Evidence item: sample-system-log.txt',
    'Method: SHA-256 content fingerprint comparison',
    '',
    '## RESULT',
    verification.matches?'Result: CONTENTS MATCH THE SAVED BASELINE':'Result: CONTENTS DIFFER FROM THE SAVED BASELINE',
    verification.matches?'Interpretation: the current sample matches the saved baseline.':'Interpretation: the current sample does not match the saved baseline.',
    '',
    '## FINGERPRINTS',
    `Original SHA-256: ${baseline.hash}`,
    `Current SHA-256: ${verification.currentHash}`,
    '',
    '## SAMPLE EVIDENCE CONTENTS',
    ...wrapPdf($('evidenceText').value),
    '',
    '## FORENSIC INSIGHT',
    ...wrapPdf(latestInsight||localInsight()),
    '',
    '## HOW THE SYSTEM WORKS',
    ...wrapPdf('The browser creates a SHA-256 fingerprint from the sample text. It saves the first fingerprint as a baseline, creates another after an edit, and compares them. Matching fingerprints mean the contents match the saved baseline; different fingerprints mean the contents changed.'),
    '',
    '## SIMPLE PRACTICAL DEMO',
    '1. Click Run presentation demo to see the full change-detection example.',
    '2. Compare the original and current SHA-256 fingerprints.',
    '3. Click Explain this result to read a plain-language explanation.',
    '4. Click Generate PDF report to save this case summary.',
    '',
    'To show an unchanged result: reset the page, save the original fingerprint, then verify without editing the sample. The fingerprints should match.',
    '',
    '## LIMITATION',
    ...wrapPdf('A matching hash supports that contents match the saved baseline. It does not prove who created the file or whether the original evidence was genuine. This report is generated from fictional training data.')
  ];
  const blob=makePdf(reportLines),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=`Evidence_Report_LAB-014_${new Date().toISOString().slice(0,10)}.pdf`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);toast('PDF report generated');
}
$('baselineBtn').addEventListener('click',saveBaseline);
$('changeBtn').addEventListener('click',()=>{if(!baseline)return;$('evidenceText').value+='\nSIMULATED CHANGE: sample contents edited';verification=null;latestInsight='';$('currentHash').textContent='Not checked';$('pdfBtn').disabled=true;$('aiOutput').classList.remove('show');setResult('wait','EDIT','Sample changed','Verify the evidence to compare the new fingerprint with the original.');updateSteps();});
$('verifyBtn').addEventListener('click',verifyEvidence);
$('evidenceText').addEventListener('input',()=>{if(baseline&&$('evidenceText').value!==baseline.content){verification=null;latestInsight='';$('currentHash').textContent='Not checked';$('pdfBtn').disabled=true;$('aiOutput').classList.remove('show');setResult('wait','EDIT','Sample edited','Run verification to compare the edited text with the original fingerprint.');}updateSteps();});
$('aiBtn').addEventListener('click',explainResult);
$('pdfBtn').addEventListener('click',generatePdf);
$('resetBtn').addEventListener('click',()=>{$('evidenceText').value=sample;baseline=null;verification=null;latestInsight='';$('baselineHash').textContent='Not created';$('currentHash').textContent='Not checked';$('changeBtn').disabled=true;$('verifyBtn').disabled=true;$('pdfBtn').disabled=true;$('aiOutput').classList.remove('show');$('aiStatus').textContent='DEMO INSIGHT';setResult('','i','Ready to begin','Save the original fingerprint to start.');updateSteps();toast('Case reset');});
$('runDemoBtn').addEventListener('click',async()=>{$('evidenceText').value=sample;await saveBaseline();$('evidenceText').value+='\nSIMULATED CHANGE: sample contents edited';updateSteps();await verifyEvidence();await explainResult();toast('Presentation demo complete');});
if(config.AI_ENDPOINT){$('aiStatus').textContent='AI READY';$('aiHint').textContent='Live AI is configured. The sample text is sent only when you request an explanation.';}
