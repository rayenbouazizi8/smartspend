import PageHeader from "../components/ui/PageHeader";
import PlannedFeature from "../components/ui/PlannedFeature";

export default function BudgetsPage() {
  return (
    <>
      <PageHeader title="Budgets" description="Monthly limits per category." />
      <PlannedFeature
        stage={7}
        summary="Budgets compare your monthly limits against stored, categorized spending."
        items={[
          "Create a monthly budget per category",
          "Current spending vs limit",
          "Remaining amount and % used",
          "Warning at 80% and over 100%",
        ]}
      />
    </>
  );
}
