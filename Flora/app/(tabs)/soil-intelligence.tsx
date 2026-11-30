import { Redirect } from "expo-router";

export default function CropPlannerRedirect() {
  return <Redirect href={"/farm-forecast"} />;
}
