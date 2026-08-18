import { app } from "./app";
import { ensureDb } from "./ensureDb";

const port = Number(process.env.PORT) || 3000;

ensureDb()
  .then(() => {
    app.listen(port, () => {
      console.log(`Server http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
