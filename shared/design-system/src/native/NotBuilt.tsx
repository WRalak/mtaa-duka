import { Screen, StateMessage } from './Surfaces';

/** Navigation scaffolding only: each screen is built in its slice from the approved frame. */
export function NotBuilt({ screen, title, slice }: { screen: string; title: string; slice: string }) {
  return (
    <Screen style={{ justifyContent: 'center' }}>
      <StateMessage
        title={title}
        body={`Screen ${screen} is built in slice ${slice} from the approved design.`}
      />
    </Screen>
  );
}
