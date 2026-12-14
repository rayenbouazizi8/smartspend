import PageHeader from "../components/ui/PageHeader";
import PlannedFeature from "../components/ui/PlannedFeature";

export default function TransactionsPage() {
  return (
    <>
      <PageHeader title="Transactions" description="Every stored transaction, searchable and editable." />
      <PlannedFeature
        stage={5}
        summary="Needs PostgreSQL persistence. Until then, try single predictions on the Categorize page."
        items={[
          "Search by merchant or description",
          "Filter by date, category and amount",
          "Prediction confidence per row",
          "Edit category (records your correction)",
          "Delete a transaction",
          "Flag rows that need review",
        ]}
      />
    </>
  );
}
