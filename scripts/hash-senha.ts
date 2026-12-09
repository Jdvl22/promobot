import bcrypt from "bcryptjs";

const senha = process.argv[2];
if (!senha) {
  console.error("Uso: npm run hash-senha -- <senha>");
  process.exit(1);
}

const hash = bcrypt.hashSync(senha, 12);
console.log(hash);
// O Next e o Docker Compose expandem `$NOME` no .env; entre aspas duplas e com cada
// `$` escrito como `\$`, os dois leem o hash intacto.
console.error(
  `\nNo .env, use exatamente esta linha:\nADMIN_PASSWORD_HASH="${hash.replaceAll("$", "\\$")}"`,
);
