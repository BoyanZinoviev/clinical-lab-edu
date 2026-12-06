import { ModulePage } from '../components/education/ModulePage';
import { AssayDiagram } from '../components/visualizations/AssayDiagram';
import { bilirubinConfig } from '../components/visualizations/assayConfigs';
import { ProtocolCard } from '../components/visualizations/ProtocolCard';
import { bilirubinContent } from '../data/content/bilirubin';
import { topicById } from '../data/topics';

export default function Bilirubin() {
  return (
    <ModulePage
      topic={topicById('bilirubin')}
      content={bilirubinContent}
      visualization={
        <>
          <AssayDiagram cfg={bilirubinConfig} />
          <ProtocolCard id="bilirubin" />
        </>
      }
    />
  );
}
