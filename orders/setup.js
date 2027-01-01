// Run setup() once from the Apps Script editor. It is safe to run again: it only writes headings on an
// empty tab, headings a tab lacks, formats, dropdowns and formulas, and never clears anything that was typed.

const HEADINGS = {
  Types: 'Name',
  Sales: 'Slug, Name, Type, Kind, Status, Opens, Closes, Capacity, Hours To Pay, Max Per Order, E-transfer Discount, Discount Per, Card, Guests, Questions, Details, Event Starts, Event Ends, Venue',
  Items: 'Sale, Name, Option, Price, Limit, Show',
  Orders: 'Token, Code, Type, Sale, Kind, Buyer Type, Name, Email, Phone, Host Name, Host Email, Discount Code, Total, Card Total, Status, Created, Deadline, Paid At, Paid Reference, Collected At, Card Session, Emails Sent, Note',
  Lines: 'Token, Order, Item, Option, Price, Person, Email, Answers, Admitted, Used At, Emailed At, Sale, Status',
  Payments: 'Ready, Reference, Method, Amount, Sender, Message, Received, Approved Order, Result, Order Code, Note',
  Discounts: 'Code, Sale, Item, Off, Limit, Expires',
  Lockers: 'Number, Blocked Until, Note',
};
// Plain text, so codes, phone numbers and references keep their zeros and nothing runs as a formula.
const TEXT_COLUMNS = {
  Types: ['Name'],
  Sales: ['Slug', 'Name', 'Questions', 'Details', 'Venue'],
  Items: ['Sale', 'Name', 'Option'],
  Orders: ['Token', 'Code', 'Sale', 'Name', 'Email', 'Phone', 'Host Name', 'Host Email', 'Discount Code', 'Paid Reference', 'Card Session', 'Note'],
  Lines: ['Token', 'Order', 'Item', 'Option', 'Person', 'Email', 'Answers'],
  Payments: ['Reference', 'Sender', 'Message', 'Approved Order', 'Order Code', 'Note'],
  Discounts: ['Code', 'Sale', 'Item', 'Off'],
};
const DATE_COLUMNS = {
  Sales: ['Opens', 'Closes', 'Event Starts', 'Event Ends'],
  Orders: ['Created', 'Deadline', 'Paid At', 'Collected At'],
  Lines: ['Used At', 'Emailed At'],
  Payments: ['Received'],
  Discounts: ['Expires'],
  Lockers: ['Blocked Until'],
};
const DROPDOWNS = {
  Sales: {
    Kind: ['ticket', 'merch', 'locker'], Status: ['draft', 'open', 'paused'], 'Discount Per': ['item', 'order'],
    Card: ['yes'], Guests: ['yes'],
  },
  Items: { Show: ['yes', 'no'] },
  Orders: { Kind: ['ticket', 'merch', 'locker'], 'Buyer Type': ['student', 'staff', 'guest'], Status: ['waiting', 'paid', 'void', 'refunded'] },
  Payments: { Method: ['e-transfer', 'cash', 'sponsor', 'card'] },
};
const CHECKBOXES = { Lines: 'Admitted', Payments: 'Ready' };
// Every blank row of Lines is read with each order, because its formulas and checkboxes make it look used.
// append() adds rows when these run out.
const ROWS = 1000;
// Given out in the order of the Types tab. Light, so the red warnings still stand out.
const COLOURS = ['#cfe2f3', '#d9ead3', '#d9d2e9', '#fff2cc', '#fce5cd', '#d0e0e3', '#ead1dc'];

function setup() {
  const book = openBook();
  book.setSpreadsheetTimeZone('America/Toronto');
  Object.keys(HEADINGS).forEach((tab) => setupTab(book, tab));
  const sheet = (tab) => book.getSheetByName(tab);
  // Column letters come from the headings as they are now, in case someone moved a column.
  const letter = (tab, heading) => String.fromCharCode(64 + columnOf(sheet(tab), heading));

  const types = SpreadsheetApp.newDataValidation().requireValueInRange(sheet('Types').getRange('A2:A'), true);
  below(sheet('Sales'), 'Type').setDataValidation(types.build());
  lookupFormulas(sheet('Lines'), letter);
  protectLookups(sheet('Lines'));
  redRows(sheet('Orders'), `=AND($${letter('Orders', 'Status')}2="waiting",$${letter('Orders', 'Deadline')}2<>"",$${letter('Orders', 'Deadline')}2<NOW())`);
  redRows(sheet('Payments'), `=LEFT($${letter('Payments', 'Result')}2,7)="flagged"`);
  redRows(sheet('Lines'), `=AND($${letter('Lines', 'Admitted')}2=FALSE,$${letter('Lines', 'Used At')}2<>"")`);
  colourRows(sheet, letter);
  doorTab(book, letter);

  if (!ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === 'everyMinute')) {
    ScriptApp.newTrigger('everyMinute').timeBased().everyMinutes(1).create();
  }
}

function setupTab(book, tab) {
  const sheet = book.getSheetByName(tab) || book.insertSheet(tab);
  const headings = HEADINGS[tab].split(', ');
  if (sheet.getLastRow() === 0) sheet.getRange(1, 1, 1, headings.length).setValues([headings]).setFontWeight('bold');
  headings.forEach((heading) => {
    // Lines is left to fail: its formula columns must stay last.
    if (tab !== 'Lines') addHeading(sheet, heading);
    columnOf(sheet, heading);
  });
  sheet.setFrozenRows(1);
  const spare = ROWS - sheet.getMaxRows();
  if (spare > 0) sheet.insertRowsAfter(sheet.getMaxRows(), spare);

  (TEXT_COLUMNS[tab] || []).forEach((h) => below(sheet, h).setNumberFormat('@'));
  (DATE_COLUMNS[tab] || []).forEach((h) => below(sheet, h).setNumberFormat('yyyy-mm-dd hh:mm'));
  Object.entries(DROPDOWNS[tab] || {}).forEach(([h, values]) => {
    const rule = SpreadsheetApp.newDataValidation().requireValueInList(values, true).setAllowInvalid(false);
    below(sheet, h).setDataValidation(rule.build());
  });
  // A checkbox rule, unlike insertCheckboxes(), leaves ticks that are already there.
  if (CHECKBOXES[tab]) {
    below(sheet, CHECKBOXES[tab]).setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
  }
}

// A Sheet made before a heading existed gets it after the last column.
function addHeading(sheet, heading) {
  const last = sheet.getLastColumn();
  if (sheet.getRange(1, 1, 1, last).getValues()[0].includes(heading)) return;
  if (last === sheet.getMaxColumns()) sheet.insertColumnAfter(last);
  sheet.getRange(1, last + 1).setValue(heading).setFontWeight('bold');
}

function columnOf(sheet, heading) {
  const column = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].indexOf(heading) + 1;
  if (!column) throw new Error(`Tab ${sheet.getName()} has no column ${heading}`);
  return column;
}

// A column without its heading.
const below = (sheet, heading) => sheet.getRange(2, columnOf(sheet, heading), sheet.getMaxRows() - 1, 1);

// Lines shows each order's sale and status, so people can filter. The script never writes these.
function lookupFormulas(lines, letter) {
  const order = `${letter('Lines', 'Order')}2:${letter('Lines', 'Order')}`;
  const orders = (heading) => `Orders!${letter('Orders', heading)}2:${letter('Orders', heading)}`;
  ['Sale', 'Status'].forEach((heading) => {
    lines.getRange(1, columnOf(lines, heading)).setFormula(
      `={"${heading}";ARRAYFORMULA(IF(${order}="","",IFERROR(VLOOKUP(${order},{${orders('Code')},${orders(heading)}},2,FALSE),"")))}`,
    );
  });
}

// Typing in a formula column breaks it for every row, so Sheets asks first. Replaces only our own protection.
function protectLookups(lines) {
  const ours = 'Filled by a formula';
  lines.getProtections(SpreadsheetApp.ProtectionType.RANGE).filter((p) => p.getDescription() === ours).forEach((p) => p.remove());
  ['Sale', 'Status'].forEach((heading) => {
    const column = String.fromCharCode(64 + columnOf(lines, heading));
    lines.getRange(`${column}:${column}`).protect().setDescription(ours).setWarningOnly(true);
  });
}

// Replaces only our own rule, so rules that execs added stay.
function redRows(sheet, formula) {
  const ours = (rule) => rule.getBooleanCondition() && rule.getBooleanCondition().getCriteriaValues()[0] === formula;
  const range = sheet.getRange(2, 1, sheet.getMaxRows() - 1, sheet.getLastColumn());
  const red = SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied(formula)
    .setBackground('#f4c7c3')
    .setRanges([range])
    .build();
  sheet.setConditionalFormatRules(sheet.getConditionalFormatRules().filter((r) => !ours(r)).concat(red));
}

// `cell` holds a row's type. N("type colour") is always 0: it marks these rules as ours.
function typeColours(names, cell) {
  return names.map(([name]) => String(name).trim()).filter(Boolean).map((name, i) => ({
    formula: `=AND(${cell}="${name.replace(/"/g, '""')}",N("type colour")=0)`,
    colour: COLOURS[i % COLOURS.length],
  }));
}

// Colours each row by its type. They go after the red rules, so red wins. Run setup again after adding a type.
function colourRows(sheet, letter) {
  const names = sheet('Types').getRange('A2:A').getValues();
  // A rule cannot name another tab directly, so Lines looks its sale's type up through INDIRECT.
  const column = (heading) => `INDIRECT("Sales!${letter('Sales', heading)}:${letter('Sales', heading)}")`;
  const cells = {
    Types: '$A2',
    Sales: `$${letter('Sales', 'Type')}2`,
    Orders: `$${letter('Orders', 'Type')}2`,
    Lines: `IFERROR(INDEX(${column('Type')},MATCH($${letter('Lines', 'Sale')}2,${column('Slug')},0)),"")`,
  };
  Object.entries(cells).forEach(([tab, cell]) => {
    const page = sheet(tab);
    const range = page.getRange(2, 1, page.getMaxRows() - 1, page.getLastColumn());
    const ours = (rule) => rule.getBooleanCondition()
      && String(rule.getBooleanCondition().getCriteriaValues()[0]).includes('N("type colour")');
    const added = typeColours(names, cell).map(({ formula, colour }) =>
      SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(formula).setBackground(colour).setRanges([range]).build());
    page.setConditionalFormatRules(page.getConditionalFormatRules().filter((r) => !ours(r)).concat(added));
  });
}

// Formulas only, apart from the sale picked in B1.
function doorTab(book, letter) {
  const door = book.getSheetByName('Door') || book.insertSheet('Door');
  const lines = (heading) => `Lines!${letter('Lines', heading)}2:${letter('Lines', heading)}`;
  const sales = (heading) => `Sales!${letter('Sales', heading)}:${letter('Sales', heading)}`;
  const count = (status) => `COUNTIFS(${lines('Sale')},$B$1,${lines('Status')},"${status}")`;
  const capacity = `IFERROR(INDEX(${sales('Capacity')},MATCH($B$1,${sales('Slug')},0)),"")`;
  const columns = ['Person', 'Item', 'Option', 'Order', 'Email'];
  const list = `{${columns.map(lines).join(',')}}`;
  const absent = `${lines('Sale')}=$B$1,${lines('Status')}="paid",${lines('Admitted')}<>TRUE`;

  door.getRange('A1:A5').setValues([['Sale'], ['Paid'], ['Admitted'], ['Not here yet'], ['Seats left']]);
  const slugs = book.getSheetByName('Sales').getRange(`${letter('Sales', 'Slug')}2:${letter('Sales', 'Slug')}`);
  door.getRange('B1').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(slugs, true).build());
  door.getRange('B2:B5').setFormulas([
    [`=${count('paid')}`],
    [`=COUNTIFS(${lines('Sale')},$B$1,${lines('Status')},"paid",${lines('Admitted')},TRUE)`],
    ['=B2-B3'],
    [`=IF(${capacity}="","no limit",${capacity}-${count('paid')}-${count('waiting')})`],
  ]);
  door.getRange('A7:E7').setValues([columns]).setFontWeight('bold');
  door.getRange('A8').setFormula(`=IFERROR(SORT(FILTER(${list},${absent})),"")`);
}

if (typeof module !== 'undefined') module.exports = { typeColours, setupTab, protectLookups };
