// Owner-controlled native identifiers. Default builds need no widget entitlement.
module.exports = ({ config }) => {
  const {
    BUDGET_IOS_ID,
    BUDGET_ANDROID_ID,
    BUDGET_EAS_ID,
    BUDGET_WIDGET_GROUP,
  } = process.env;
  if (BUDGET_IOS_ID) config.ios.bundleIdentifier = BUDGET_IOS_ID;
  if (BUDGET_ANDROID_ID) config.android.package = BUDGET_ANDROID_ID;
  if (BUDGET_EAS_ID)
    config.extra = { ...config.extra, eas: { projectId: BUDGET_EAS_ID } };
  if (BUDGET_WIDGET_GROUP) {
    if (
      !config.ios.bundleIdentifier ||
      !BUDGET_WIDGET_GROUP.startsWith('group.')
    )
      throw Error(
        'Provide BUDGET_IOS_ID and a registered BUDGET_WIDGET_GROUP.',
      );
    const definitions = [
      [
        'RecordedBudget',
        'Recorded balance',
        'Balance and spending in LKR',
        ['systemSmall', 'systemMedium'],
      ],
      [
        'BudgetShortcuts',
        'Quick entry',
        'Record income, expenses or view accounts',
        ['systemMedium'],
      ],
    ];
    config.plugins.push([
      'expo-widgets',
      {
        groupIdentifier: BUDGET_WIDGET_GROUP,
        widgets: definitions.map(
          ([name, displayName, description, supportedFamilies]) => ({
            name,
            displayName,
            description,
            ios: {
              supportedFamilies,
              initialLayout: 'src/widgets/' + name + '.js',
            },
          }),
        ),
      },
    ]);
    config.extra = { ...config.extra, budgetWidgets: true };
  }
  return config;
};
