import { Block, Checkbox, useListState } from '@plocks/ui';

export function Demo() {
  const [tasks, handlers] = useListState([
    { label: 'Design', done: true },
    { label: 'Build', done: false },
    { label: 'Ship', done: false },
  ]);

  return (
    <Block gap="sm">
      {tasks.map((task, index) => (
        <Checkbox
          key={task.label}
          label={task.label}
          checked={task.done}
          onChange={(done) => handlers.setItemProp(index, 'done', done)}
        />
      ))}
    </Block>
  );
}
