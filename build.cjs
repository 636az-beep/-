const fs=require("fs");
let js=['app','screen'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n');
new Function(js);
fs.writeFileSync('拾页-P01.html',fs.readFileSync('src/shell.html','utf8').replace('/*APP*/',()=>js));
