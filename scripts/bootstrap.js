const {spawnSync}=require("child_process");
const path=require("path");
const bin=path.join(process.execPath,"..",'npm');
const r=spawnSync(bin,["install"],{stdio:"inherit",cwd:"/Users/rootkit/Documents/Dev/aidebait",env:process.env});
process.exit(r.status??1);
