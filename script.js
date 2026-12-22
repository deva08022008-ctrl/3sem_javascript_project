const editor = document.getElementById('editor');
const preview = document.getElementById('preview');
const stats = document.getElementById('stats');
const cursorInfo = document.getElementById('cursorInfo');
const toast = document.getElementById('toast');
let toastTimer;

const sample = `# Welcome to Markdown Live Previewer

Type Markdown on the left and see the result instantly on the right.

## Text formatting
Use **bold**, *italic*, ~~strikethrough~~ and \`inline code\`.

## Lists
- HTML gives a page its structure
- CSS controls the design
- JavaScript adds interaction

1. Write your content
2. Preview your document
3. Download your Markdown file

## Task list
- [x] Open the editor
- [ ] Write your own Markdown

## Blockquote
> Markdown makes formatted writing easy.

## Code block
\`\`\`javascript
function greet(name) {
  return "Hello, " + name + "!";
}
console.log(greet("Markdown"));
\`\`\`

## Table
| Feature | Status |
| --- | --- |
| Live preview | Working |
| Theme switch | Light / Dark |
| Download | Ready |

[Learn Markdown](https://www.markdownguide.org/)
`;

function notify(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 1700);
}
function render() {
  const source = editor.value;
  const words = source.trim() ? source.trim().split(/\\s+/).length : 0;
  stats.textContent = `${words} words · ${source.length} characters`;
  if (typeof marked === 'undefined' || typeof DOMPurify === 'undefined') {
    preview.textContent = 'Markdown renderer unavailable. Check your internet connection and refresh.';
    return;
  }
  marked.setOptions({gfm:true, breaks:true});
  preview.innerHTML = DOMPurify.sanitize(marked.parse(source), {USE_PROFILES:{html:true}});
  updateCursor();
}
function updateCursor() {
  const before = editor.value.slice(0, editor.selectionStart).split('\\n');
  cursorInfo.textContent = `LINE ${before.length} · COL ${before[before.length-1].length+1}`;
}
function insert(text) {
  editor.setRangeText(text, editor.selectionStart, editor.selectionEnd, 'end');
  editor.focus(); render();
}
function wrap(before, after, placeholder) {
  const start=editor.selectionStart, end=editor.selectionEnd;
  const selected=editor.value.slice(start,end)||placeholder;
  editor.setRangeText(before+selected+after,start,end,'select');
  editor.setSelectionRange(start+before.length,start+before.length+selected.length);
  editor.focus(); render();
}
const actions = {
  bold:()=>wrap('**','**','bold text'),
  italic:()=>wrap('*','*','italic text'),
  strike:()=>wrap('~~','~~','strikethrough'),
  inlineCode:()=>wrap('`','`','code'),
  h1:()=>insert('# Heading 1'),
  h2:()=>insert('## Heading 2'),
  h3:()=>insert('### Heading 3'),
  quote:()=>insert('> Blockquote'),
  code:()=>insert('```javascript\\n// Your code here\\n```'),
  ul:()=>insert('- List item\\n- List item'),
  ol:()=>insert('1. First item\\n2. Second item'),
  task:()=>insert('- [ ] Task to do\\n- [x] Completed task'),
  link:()=>wrap('[','](https://example.com)','link text'),
  image:()=>insert('![Image description](https://example.com/image.jpg)'),
  table:()=>insert('| Column 1 | Column 2 |\\n| --- | --- |\\n| Item 1 | Item 2 |'),
  hr:()=>insert('\\n---\\n')
};
document.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click',()=>actions[button.dataset.action]?.()));
editor.addEventListener('input',render);
editor.addEventListener('click',updateCursor);
editor.addEventListener('keyup',updateCursor);
editor.addEventListener('keydown',event=>{
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='b'){event.preventDefault();actions.bold();}
  else if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='i'){event.preventDefault();actions.italic();}
  else if(event.key==='Tab'){event.preventDefault();insert('  ');}
});
document.getElementById('themeBtn').addEventListener('click',()=>{
  const light=document.body.classList.toggle('light');
  document.getElementById('themeBtn').textContent=light?'☾ Dark mode':'☀ Light mode';
  notify(light?'Light theme enabled':'Dark theme enabled');
});
document.getElementById('newBtn').addEventListener('click',()=>{
  if(editor.value&&!confirm('Create a new empty document?'))return;
  editor.value='';document.getElementById('documentName').textContent='▤ Untitled document';render();editor.focus();notify('New document created');
});
document.getElementById('openBtn').addEventListener('click',()=>document.getElementById('fileInput').click());
document.getElementById('fileInput').addEventListener('change',async event=>{
  const file=event.target.files?.[0];if(!file)return;
  editor.value=await file.text();document.getElementById('documentName').textContent='▤ '+file.name;render();notify('Markdown file opened');event.target.value='';
});
document.getElementById('downloadBtn').addEventListener('click',()=>{
  const blob=new Blob([editor.value],{type:'text/markdown;charset=utf-8'});
  const url=URL.createObjectURL(blob);const a=document.createElement('a');
  a.href=url;a.download='my-markdown.md';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);notify('Markdown file downloaded');
});
document.getElementById('copyHtmlBtn').addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(preview.innerHTML);notify('Preview HTML copied');}
  catch{notify('Clipboard access unavailable in this browser');}
});
document.getElementById('focusBtn').addEventListener('click',event=>{
  document.getElementById('panes').classList.toggle('focus-mode');
  const focused=document.getElementById('panes').classList.contains('focus-mode');
  event.currentTarget.textContent=focused?'Show preview':'Focus editor';
});
editor.value=sample;
render();
