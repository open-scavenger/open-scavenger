import { define } from "@/utils.ts";
import { Head } from "fresh/runtime";
import StationForm from "@/islands/StationForm.tsx";

export default define.page(function CreateStation() {
  return (
    <div class="container" style={{ paddingTop: "2rem", paddingBottom: "2rem" }}>
      <Head>
        <title>Add Station — Open Scavenger</title>
      </Head>

      <a href="/" style={{ color: "#16a34a", fontSize: "0.875rem", textDecoration: "none" }}>
        &larr; Back
      </a>

      <h1 style={{ fontSize: "1.5rem", fontWeight: 700, marginTop: "1rem", marginBottom: "1.5rem" }}>
        Add Station
      </h1>

      <StationForm />
    </div>
  );
});
