import "dotenv/config";
import app from "./app.js";

const port = Number(process.env.PORT || 8787);

app.listen(port, () => {
  console.log(`MatchDay Copilot API running on port ${port}`);
});
