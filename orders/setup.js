// Run setup() once from the Apps Script editor. After that everyMinute() runs it when the tabs change. It is safe to run again: it only writes headings on an
// empty tab, headings a tab lacks, formats, dropdowns and formulas, and never clears anything that was typed.

const HEADINGS = {
  Types: 'Name',
  Sales: 'Slug, Name, Type, Kind, Status, Opens, Closes, Capacity, Hours To Pay, Max Per Order, E-transfer Discount, Discount Per, Card, Guests, Questions, Details, Event Starts, Event Ends, Venue, Image',
  Items: 'Sale, Name, Option, Price, Limit, Show, Details',
  Orders: 'Token, Code, Type, Sale, Kind, Buyer Type, Name, Email, Phone, Host Name, Host Email, Discount Code, Total, Card Total, Status, Created, Deadline, Paid At, Paid Reference, Collected At, Card Session, Emails Sent, Note',
  Lines: 'Token, Order, Item, Option, Price, Person, Email, Answers, Admitted, Used At, Emailed At, Sale, Status',
  Payments: 'Ready, Reference, Method, Amount, Sender, Message, Received, Approved Order, Result, Order Code, Note, Sale',
  Discounts: 'Code, Sale, Item, Off, Limit, Expires',
  Lockers: 'Number, Blocked Until, Note, Rented By',
  Songs: 'Requested, Song, Artist, Playlist',
};
// Plain text, so codes, phone numbers and references keep their zeros and nothing runs as a formula.
const TEXT_COLUMNS = {
  Types: ['Name'],
  Sales: ['Slug', 'Name', 'Questions', 'Details', 'Venue', 'Image'],
  Items: ['Sale', 'Name', 'Option', 'Details'],
  Orders: ['Token', 'Code', 'Sale', 'Name', 'Email', 'Phone', 'Host Name', 'Host Email', 'Discount Code', 'Paid Reference', 'Card Session', 'Note'],
  Lines: ['Token', 'Order', 'Item', 'Option', 'Person', 'Email', 'Answers'],
  Payments: ['Reference', 'Sender', 'Message', 'Approved Order', 'Order Code', 'Note'],
  Discounts: ['Code', 'Sale', 'Item', 'Off'],
  Songs: ['Song', 'Artist'],
};
const DATE_COLUMNS = {
  Sales: ['Opens', 'Closes', 'Event Starts', 'Event Ends'],
  Orders: ['Created', 'Deadline', 'Paid At', 'Collected At'],
  Lines: ['Used At', 'Emailed At'],
  Payments: ['Received'],
  Discounts: ['Expires'],
  Lockers: ['Blocked Until'],
  Songs: ['Requested'],
};
const DROPDOWNS = {
  Sales: {
    Kind: ['ticket', 'merch', 'locker', 'rsvp'], Status: ['draft', 'announced', 'open', 'paused'], 'Discount Per': ['item', 'order'],
    Card: ['yes'], Guests: ['yes'],
  },
  Items: { Show: ['yes', 'no'] },
  Orders: { Kind: ['ticket', 'merch', 'locker', 'rsvp'], 'Buyer Type': ['student', 'staff', 'guest'], Status: ['waiting', 'paid', 'void', 'refunded'] },
  Payments: { Method: ['e-transfer', 'cash', 'sponsor', 'card'] },
  Songs: { Playlist: ['yes', 'no'] },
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
  console.log('Tabs are ready. Writing formulas and colours.');
  const sheet = (tab) => book.getSheetByName(tab);
  // Column letters come from the headings as they are now, in case someone moved a column.
  const letter = (tab, heading) => String.fromCharCode(64 + columnOf(sheet(tab), heading));

  const types = SpreadsheetApp.newDataValidation().requireValueInRange(sheet('Types').getRange('A2:A'), true);
  below(sheet('Sales'), 'Type').setDataValidation(types.build());
  lookupFormulas(sheet('Lines'), 'Order', ['Sale', 'Status'], letter);
  lookupFormulas(sheet('Payments'), 'Order Code', ['Sale'], letter);
  lockerNames(sheet('Lockers'), letter);
  summaryTab(book, letter);
  rsvpTab(book, letter);
  protectLookups(sheet('Lines'), ['Sale', 'Status']);
  protectLookups(sheet('Payments'), ['Sale']);
  protectLookups(sheet('Lockers'), ['Rented By']);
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
  delete shapes[tab];
  const headings = HEADINGS[tab].split(', ');
  if (sheet.getLastRow() === 0) sheet.getRange(1, 1, 1, headings.length).setValues([headings]).setFontWeight('bold');
  // Lines is left to fail: its formula columns must stay last.
  if (tab !== 'Lines') headings.forEach((heading) => addHeading(sheet, heading));
  headings.forEach((heading) => columnOf(sheet, heading));
  sheet.setFrozenRows(1);
  const shape = shapeOf(sheet);
  if (shape.rows < ROWS) {
    sheet.insertRowsAfter(shape.rows, ROWS - shape.rows);
    shape.rows = ROWS;
  }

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
  const { headings } = shapeOf(sheet);
  if (headings.includes(heading)) return;
  const last = headings.length;
  if (last === sheet.getMaxColumns()) sheet.insertColumnAfter(last);
  sheet.getRange(1, last + 1).setValue(heading).setFontWeight('bold');
  headings.push(heading);
}

// Each tab's headings and number of rows, read once in a run: a read after a write waits for every formula to be worked out again.
const shapes = {};
function shapeOf(sheet) {
  const tab = sheet.getName();
  shapes[tab] = shapes[tab] || { headings: sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0], rows: sheet.getMaxRows() };
  return shapes[tab];
}

function columnOf(sheet, heading) {
  const column = shapeOf(sheet).headings.indexOf(heading) + 1;
  if (!column) throw new Error(`Tab ${sheet.getName()} has no column ${heading}`);
  return column;
}

// A column without its heading.
const below = (sheet, heading) => sheet.getRange(2, columnOf(sheet, heading), shapeOf(sheet).rows - 1, 1);

// Lines and Payments show each order's sale, so people can filter. The script never writes these.
function lookupFormulas(page, key, headings, letter) {
  const order = `${letter(page.getName(), key)}2:${letter(page.getName(), key)}`;
  const orders = (heading) => `Orders!${letter('Orders', heading)}2:${letter('Orders', heading)}`;
  headings.forEach((heading) => {
    page.getRange(1, columnOf(page, heading)).setFormula(
      `={"${heading}";ARRAYFORMULA(IF(${order}="","",IFERROR(VLOOKUP(${order},{${orders('Code')},${orders(heading)}},2,FALSE),"")))}`,
    );
  });
}

// Who has each locker, and for when. Waiting orders are marked.
function lockerNames(lockers, letter) {
  const lines = (heading) => `Lines!${letter('Lines', heading)}$2:${letter('Lines', heading)}`;
  const who = `${lines('Person')}&" ("&${lines('Option')}&IF(${lines('Status')}="waiting",", not paid","")&")"`;
  const theirs = `FILTER(${who},${lines('Item')}="Locker "&n,(${lines('Status')}="paid")+(${lines('Status')}="waiting"))`;
  const number = letter('Lockers', 'Number');
  lockers.getRange(1, columnOf(lockers, 'Rented By'))
    .setFormula(`={"Rented By";MAP(${number}2:${number},LAMBDA(n,IF(n="","",IFERROR(TEXTJOIN("; ",TRUE,${theirs}),""))))}`);
}

// One row for each sale of any kind: tickets, merch and lockers. Formulas only.
function summaryTab(book, letter) {
  const page = book.getSheetByName('Summary') || book.insertSheet('Summary');
  const all = (tab, heading) => `${tab}!${letter(tab, heading)}$2:${letter(tab, heading)}`;
  const count = (status) => `COUNTIFS(${all('Lines', 'Sale')},s,${all('Lines', 'Status')},"${status}")`;
  const money = (total, card) => `SUMIFS(${all('Orders', total)},${all('Orders', 'Sale')},s,${all('Orders', 'Status')},"paid",${all('Orders', 'Paid Reference')},"${card}pi_*")`;
  const capacity = `INDEX(${all('Sales', 'Capacity')},MATCH(s,${all('Sales', 'Slug')},0))`;
  const kind = `INDEX(${all('Sales', 'Kind')},MATCH(s,${all('Sales', 'Slug')},0))`;
  const columns = {
    Paid: count('paid'),
    'Held, not paid': count('waiting'),
    Money: `${money('Total', '<>')}+${money('Card Total', '')}`,
    'To collect': `IF(${kind}="merch",COUNTIFS(${all('Orders', 'Sale')},s,${all('Orders', 'Status')},"paid",${all('Orders', 'Collected At')},""),"")`,
    Left: `IF(${kind}="locker","see Lockers",IF(${capacity}="","no limit",${capacity}-${count('paid')}-${count('waiting')}))`,
  };
  const sales = ['Slug', 'Type', 'Kind', 'Status'];
  page.getRange('A1').setFormula(`={"Sale","Type","Kind","Status";FILTER({${sales.map((h) => all('Sales', h)).join(',')}},${all('Sales', 'Slug')}<>"")}`);
  Object.entries(columns).forEach(([heading, formula], i) => {
    page.getRange(1, sales.length + 1 + i).setFormula(`={"${heading}";MAP($A$2:$A,LAMBDA(s,IF(s="","",${formula})))}`);
  });
  page.getRange('1:1').setFontWeight('bold');
  page.setFrozenRows(1);
}

// Everyone who is coming to each event, one row each. Formulas only: a cancelled RSVP leaves it by itself.
function rsvpTab(book, letter) {
  const page = book.getSheetByName('RSVPs') || book.insertSheet('RSVPs');
  const lines = (heading) => `Lines!${letter('Lines', heading)}$2:${letter('Lines', heading)}`;
  const answer = (label) => `IFERROR(REGEXEXTRACT(${lines('Answers')},"${label}: ([^;]*)"),"")`;
  const columns = {
    Event: lines('Sale'), 'First name': answer('First name'), 'Last name': answer('Last name'), UTORid: answer('UTORid'), Email: lines('Email'),
    'Student number': answer('Student number'),
    'Other answers': `REGEXREPLACE(${lines('Answers')},"^First name: .*?Student number: [^;]*(; )?","")`,
    'Checked in': `IF(${lines('Admitted')},"yes","")`, Order: lines('Order'),
  };
  const headings = Object.keys(columns);
  const rows = `FILTER({${Object.values(columns).join(',')}},${lines('Item')}="RSVP",${lines('Status')}="paid")`;
  page.getRange('A1').setFormula(`=ARRAYFORMULA({${headings.map((h) => `"${h}"`).join(',')};IFERROR(${rows},{${headings.map(() => '""').join(',')}})})`);
  page.getRange('1:1').setFontWeight('bold');
  page.setFrozenRows(1);
}

// Typing in a formula column breaks it for every row, so Sheets asks first. Replaces only our own protection.
function protectLookups(lines, headings) {
  const ours = 'Filled by a formula';
  lines.getProtections(SpreadsheetApp.ProtectionType.RANGE).filter((p) => p.getDescription() === ours).forEach((p) => p.remove());
  headings.forEach((heading) => {
    const column = String.fromCharCode(64 + columnOf(lines, heading));
    lines.getRange(`${column}:${column}`).protect().setDescription(ours).setWarningOnly(true);
  });
}

// Replaces only our own rule, so rules that execs added stay.
function redRows(sheet, formula) {
  const ours = (rule) => rule.getBooleanCondition() && rule.getBooleanCondition().getCriteriaValues()[0] === formula;
  const range = sheet.getRange(2, 1, shapeOf(sheet).rows - 1, shapeOf(sheet).headings.length);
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
  const bySale = (tab) => `IFERROR(INDEX(${column('Type')},MATCH($${letter(tab, 'Sale')}2,${column('Slug')},0)),"")`;
  const cells = {
    Types: '$A2',
    Sales: `$${letter('Sales', 'Type')}2`,
    Orders: `$${letter('Orders', 'Type')}2`,
    Lines: bySale('Lines'),
    Payments: bySale('Payments'),
    Summary: '$B2',
  };
  Object.entries(cells).forEach(([tab, cell]) => {
    const page = sheet(tab);
    const range = page.getRange(2, 1, shapeOf(page).rows - 1, shapeOf(page).headings.length);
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
