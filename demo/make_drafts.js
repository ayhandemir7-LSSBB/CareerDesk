/* Prints the contents of the PDFs for make_answers.py, because the drafts come from the JavaScript of the screens.
   In: the profile, the roles and the answers of the assistant. Out: a list of [cv or letter, its rows]. */
const {readFileSync}=require('node:fs');
const Desk=require('../frontend/engine'), Assistant=require('../frontend/assistant');
const {profile,roles,answers,answered,limits}=JSON.parse(readFileSync(0,'utf8'));
Desk.personalise(profile);
const pages=[];
for(const job of roles){
 const first=Desk.draft(job,profile,''), drafts=[first];
 for(const answer of job.id===answered?answers:[]){
  const draft=structuredClone(first);
  // The app checks each answer of the assistant, so a prepared one must pass too.
  const problems=[...Assistant.apply(draft,answer),...Assistant.checks(job,profile,draft),...answer.headline&&answer.letter?Assistant.format(draft,limits):[]];
  if(problems.length)throw Error(answer.reply+'\n'+problems.join('\n'));
  drafts.push(draft);
 }
 // The headline of the CV also stands above every letter.
 const letters=new Set(drafts.map(d=>d.letter)), headlines=new Map(drafts.toReversed().map(d=>[d.tag,d]));
 for(const draft of headlines.values()){
  pages.push(['cv',Desk.pages(job,profile,draft).cv]);
  for(const letter of letters)pages.push(['letter',Desk.pages(job,profile,{...draft,letter}).letter]);
 }
}
process.stdout.write(JSON.stringify(pages));
