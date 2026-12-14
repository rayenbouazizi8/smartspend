import PageHeader from "../components/ui/PageHeader";
import PlannedFeature from "../components/ui/PlannedFeature";

export default function ImportPage() {
  return (
    <>
      <PageHeader
        title="Import CSV"
        description="Upload a bank export, map its columns, review predictions, then save."
      />
      <PlannedFeature
        stage={5}
        summary="The batch prediction endpoint (/api/predict/batch) is already in place for this flow. See ml/sample_data/example_transactions.csv for the supported format."
        items={[
          "Upload a CSV file",
          "Map date, description, amount, currency columns",
          "Validate rows with clear errors",
          "Predict categories for expenses",
          "Correct categories before saving",
          "Income rows kept, not sent to the model",
        ]}
      />
    </>
  );
}
