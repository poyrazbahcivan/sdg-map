import next from "eslint-config-next";

const config = [
  { ignores: ["out/**", ".next/**", "public/**", "data/**"] },
  ...next,
];
export default config;
