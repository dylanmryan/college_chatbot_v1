import { runGoldenEval } from "@/lib/worker";

async function main() {
  const result = await runGoldenEval("local-script");
  console.log(JSON.stringify(result, null, 2));
}

void main();
