import { ModulePage } from '../components/education/ModulePage';
import { AssayDiagram } from '../components/visualizations/AssayDiagram';
import { totalProteinConfig } from '../components/visualizations/assayConfigs';
import { ProtocolCard } from '../components/visualizations/ProtocolCard';
import { totalProteinContent } from '../data/content/totalProtein';
import { topicById } from '../data/topics';

export default function TotalProtein() {
  return (
    <ModulePage
      topic={topicById('obsht-beltak')}
      content={totalProteinContent}
      visualization={
        <>
          <AssayDiagram cfg={totalProteinConfig} />
          <ProtocolCard id="obsht-beltak" />
        </>
      }
    />
  );
}
