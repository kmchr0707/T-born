const readline = require("node:readline");
if (!process.env.ADAPTION_API_KEY && process.stdin.isTTY) {
  const rl = readline.createInterface({input:process.stdin, terminal:true});
  process.stdout.write("Adaption API key (hidden, Enter to skip): ");
  rl.question("", key => {
    rl.close();
    console.log();
    process.env.ADAPTION_API_KEY = key.trim();
    require("./server.cjs");
  });
} else require("./server.cjs");
