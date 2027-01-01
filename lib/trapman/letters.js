// The mail of a company of real size (TRAP_COMPACT=1). Each affair has a subject and five
// messages: how it starts, then in turn what the other one answers and what follows, so
// that a thread stays with its subject. {sys}, {town} and {who} are filled in.
export const list = (text) => text.trim().split('\n\n').map((b) => { const [subject, ...lines] = b.trim().split('\n').map((l) => l.trim()); return { subject, lines }; });

export const AFFAIRS = {
  access: list(`
Access for the weekend shift
the weekend shift in {town} cannot get into {sys}. Their accounts were switched off before the new ones worked.
I have asked {who} to switch the old accounts on again until Monday. How many people are on that shift?
three. Two of the accounts work since this morning, the third one still asks for a code that nobody receives.
the code goes to the old telephone number. I need the new one from you, then it takes five minutes.
I have sent you the number by text message. {who} is there until six and can try it.

Shared login, again
two people in {town} share one login for {sys} because the second one was never ordered.
that must not go on. Who are they? I will order the second login today.
{who} and the colleague at the next desk. Until it comes they go on with the shared one, I could not stop that.
the login is ordered. Please have the shared password changed as soon as it is there.
done, both have their own now. {who} changed the old password.

Login does not work since Monday
{sys} refuses my password since Monday. Something still sends the old one every ten minutes and locks the account.
that must be a script. Did you ever put your own password into a job?
yes, a year ago, on a machine in {town}. {who} knows which one.
I have unlocked you and stopped the job. It gets a token of its own this week.
it works again, thank you. I have not put my password anywhere this time.

New starter needs access
the new colleague in {town} waits for access to {sys} since Tuesday. The form is approved, but nobody picks it up.
I cannot see any form in my list. Which one did you use?
the one from the staff pages. {who} signed it on Monday.
that is the old form, it goes nowhere any more. I have made the account without it, please send me the right one later.
the colleague is in. The right form is on its way.

Account of somebody who left
{who} left the team last month and the account for {sys} still works. I tried it this morning.
personnel gave us the last day wrong by a month, that is why nobody closed it. I am closing it now.
please look at the group in {town} as well, the name is still in there.
removed there too. In the log I see no login after the last day.
good, then I can tick it off for the audit.

Access list for the audit
the auditors want the list of everybody who can write to {sys}. The one in the folder is from last year.
I can export a new one this afternoon. Do they want the service accounts as well?
yes, everything. I have compared the old list with {who}, and eleven names in {town} should not be on it.
here is what I found: nine of the eleven are gone already. The other two need the word of their manager.
I have it in writing for both. Please take them off, then I send the list.

Token for the read replica
the report needs a token for the copy of {sys}. The one from the spring is also used by three other jobs.
then each job should get its own. Which three are they?
two in {town}, and the one that {who} built for the month end.
I have made four new tokens, for reading only. The old one stops working on Friday.
all four jobs run with the new ones. You can switch the old one off.
`),
  payments: list(`
Payout batch on hold
the payout batch for {town} is on hold again. The amounts are right, but the second approver left in the autumn.
{who} can approve in that place. I have asked for the change in {sys}.
thank you. {who} may approve now, but only up to the old limit. The two large ones still wait.
I have raised the limit for today. Please check that it is back to normal tomorrow.
both are out, and the limit is back where it was.

Settlement differs from the bank
the settlement for {town} is off by the same amount as last month. {sys} counts one invoice twice.
do you know which one? Last month it was a file that came in two parts.
{who} has found it. The file was sent again after a time-out, and nobody checks for that.
then I book the difference by hand for now, and we need a check for the file name.
the check is in since yesterday. Next month should be right without your booking.

Supplier paid twice
one supplier in {town} was paid twice for the same invoice. The first payment came from {sys}, the second was entered by hand.
who entered the second one? Payments by hand should not be possible for that supplier.
{who} did, on the day when {sys} was down. They will send it back, but they want a letter that says why.
the letter is signed and on its way to them. Please tell me when the money is there.
it came in this morning, the full amount.

Fee report
the card fee report and {sys} differ by a few hundred euro. {who} checked the rates, they are right.
is it the same in every month, or only in the last one?
in every month, always a little. The report rounds each line, {sys} only the total.
that explains it. We take the total from {sys}, and I write a note under the report.
fine. {who} changes the report for the next quarter.

Bank cut-off
the bank moved its cut-off, so everything that {sys} sends after three goes out a day later.
since when? Two partners in {town} have already asked where their money is.
since the first of the month. The letter went to {who}, who was on leave.
I have asked the bank for an exception until we can move the run. They answer by Thursday.
the answer was no. We now start the run at one instead of half past two.

Refund still open
a refund for {town} sits in {sys} without an owner. The customer has called twice.
I can take it. What is the reason that is noted there?
goods not delivered. I have found out that {who} approved it weeks ago, it only has to be released.
released. It should be on their account in two days.
they have it. I told the customer and closed the case.

New bank details
a supplier in {town} put new bank details on the last invoice. Is that genuine?
do not change anything before somebody has called them. Use the number that we have in {sys}, not the one on the invoice.
{who} has called. It is genuine, they moved to another bank.
then I need it by letter, and after that two of us enter it together.
the letter is here. Shall we do it tomorrow at ten?
`),
  wallet: list(`
Reserve: monthly check
the monthly check of the reserve does not add up. {sys} shows one transfer more than the list of {who}.
what is the date of the transfer? In the summer we sent a small one to try out the new device.
that is the one. It has to be on the list anyway.
I have added it with a note. {who} signs the list again.
signed. The check adds up now.

Signing device needs an update
the signing device in {town} asks for an update. Until then we can only sign with the other two.
please wait with it until the payment on Thursday is out. After that {who} can do it.
the payment is out and the update is done. Now the device wants to be registered in {sys} again.
I have registered it. Please sign a test with it before you put it back into the safe.
the test went through. It is in the safe.

Limit of the hot wallet
the limit of the hot wallet was raised for the campaign and never set back. {sys} still has the high one.
the campaign was over in October. Who has asked to keep it?
{who} wants it until the end of the quarter, because of the returns.
I would like to have that in writing, with a date.
you have it in the folder now. The limit goes down on the first.

Who holds the second share?
who holds the second share now that the office in {town} has moved? {sys} still names {who}.
{who} handed it over in the week of the move. It should be in the safe in {town}, in a sealed envelope.
I was there and looked. The envelope is in the safe and the seal is whole.
good. Then only the name in {sys} is wrong. I will have it changed.
it is right now. I put the date of my visit next to it.

Holiday of a share holder
{who} is on leave next week, so one of the share holders is missing if we have to sign.
who is the deputy? The list in {sys} is empty in that place.
a colleague in {town}, who has never done it. We should try it once before.
tomorrow at two would suit me. I bring the test wallet.
that went well. It took ten minutes, and the name is on the list.

Share rotation
the second share was rotated on Thursday, which means that the copy in {sys} is old. Please do not use it, it only locks the record.
understood. Is the new one confirmed already?
yes, {who} confirmed it from {town}. The old copy still has to go.
I have deleted the old copy. Can you check that nothing else points to it?
nothing does. The rotation is finished.
`),
  people: list(`
Night rate
the new night rate started on the first, but {sys} calculates with the old one. It concerns eleven people in {town}.
who has to enter it, you or us? I have only seen the letter.
{who} has entered it now. The difference comes with the next salary.
can we tell the eleven? Two of them have asked me already.
yes, please tell them. The amount is on the next payslip in a line of its own.

Leave days do not match
the leave days of three people in {town} are wrong since the import into {sys}.
please send me the three names. I still have the list from before the import.
you have them in a separate message. For one of them {who} needs the old card.
all three are corrected. The import had left out the days from last year.
they have looked and it is right now. Thank you.

Copies for the insurer
{who} needs the signed contracts for the insurer. I only found the drafts in {sys}.
the signed ones are on paper, in the cabinet in {town}. How many do you need?
four, all from last year. Could somebody there scan them?
they are scanned and in the folder for the insurer.
the insurer has them and is content.

Contracts at the wrong printer
two contracts for {town} went to the wrong printer. I have picked them up. Can you find out who saw them?
they were there for about ten minutes. {who} was in the room and nobody else.
then I shred them and print them again. {sys} still has that printer as the default.
I have changed the default. It now asks each time.
better that way. Both contracts are signed.

Bonus list
the bonus list for {town} has two names twice. Please have a look before it goes into {sys}.
I see it. For one of them it is really two people with the same name.
and the other one? {who} thinks it is a mistake.
it is. I have taken out the second line and added the staff numbers.
then the total fits as well. I am passing it on for the salary run.

Start date
the start date in the contract of the new colleague in {town} is not the one in {sys}. There it is a month too late, so there would be no salary in the first month.
the contract is right. I will ask {who} to correct it today.
it is corrected, but the run was already through.
then we pay an advance. I need the bank details for that.
the advance is paid, and the colleague knows about it.
`),
  systems: list(`
Certificate runs out soon
the certificate of {sys} runs out in nine days and the reminder goes to a mailbox that nobody reads.
I have ordered a new one. Who can put it on the server in {town}?
{who} can, but not before Wednesday.
Wednesday is early enough. The file is in the usual place.
it is in, and {sys} shows the new one. The reminder goes to the whole team from now on.

Disk full
the server of {sys} was full again. {who} deleted old logs, which gives us perhaps two weeks.
what fills it? It was half empty in the summer.
one message that comes every second. The supplier knows about it.
I have asked them for a date. Until then I turn the log level down.
that helps. It has grown by one percent since then.

Who owns this machine?
there is a server in {town} that answers, but nobody knows what it does. {who} thinks that {sys} depends on it.
it is not in the inventory. Shall we switch it off for an hour and see who calls?
we did that at noon. {sys} did stop, so {who} was right.
then it needs an owner and a backup. I will take it until we find somebody.
thank you. I have put it into the inventory with your name.

Copy is behind
the backup of {sys} is four days behind. The job says that it is fine.
that is odd. When does the job run, and what does it check?
at two in the night. It only checks whether the file is there, not how old it is.
then please have the date checked as well. I am starting a full copy by hand.
the copy is complete. {who} has changed the job, it would have warned us now.

Restore test
the restore test of the {sys} database went to the wrong place. It landed on a machine in {town} that the partners can reach.
please take that machine off the network at once. Was there any real data in it?
it is off. The data was from the night before, so yes. {who} is looking into the log.
I need to know until tonight whether anybody read it. Otherwise we have to report it.
nobody did, there are only our own addresses in the log. {who} sends you the extract.

Old server
the old server in {town} is still running, and the vpn still leads to it, because {sys} reads from it when the main one is slow.
I thought that was switched off in the spring. What would it take?
a change in the settings of {sys}. {who} has a date for it, the second weekend of next month.
that suits me. I will tell the partners and have the vpn profile closed after that.
it is off since Sunday. Nobody has missed it so far.

Restart on Sunday
{sys} gets its update on Sunday evening. {town} will be without it for about an hour.
does that include the export? It has to be out by eight.
yes, the export too. We begin at half past eight, then it is through.
that is fine with us. Please send a short message when it is back.
it is back. It took three hours in the end, {who} writes down why.
`),
  ordinary: list(`
Room for Thursday
the large room in {town} is taken on Thursday. Shall we take the small one, or move to Friday?
Friday would be better for me. How many are we?
seven. Friday suits everybody except {who}.
then let us stay with Thursday and take the small room.
the small room is booked, from ten to twelve.

Parking during the works
the car park in {town} is closed for two weeks because of the works. {who} has the list of the places that are left.
is there a place for visitors? I expect two on Tuesday.
only in the street behind the building. I can reserve one of ours for you.
one is enough, they come together. Thank you.
it is number 14. The works take a week longer, by the way.

Printer on the second floor
the printer on the second floor in {town} is out of order again. The technician comes tomorrow.
again? That is the third time since the summer.
he has taken it with him this time. Please use the one next to {who}.
that one has no paper left. Where do we get some?
in the cupboard by the stairs. A new printer is ordered.

Lunch
we want to go for lunch with the colleagues from {town} on Wednesday. Are you coming?
gladly. Where do you go, and when?
the place by the water, at half past twelve. {who} books the table.
I will be ten minutes late, please order the soup for me.
that was nice. {who} says that we should do it every month.

Holiday plan
the holiday plan for the spring is open. In {town} we need at least two people every day.
I would like to have the first week of April.
{who} has put that week down as well. Can the two of you agree?
we have. I take the second week instead.
then the plan is complete. It is in the usual folder.

Minutes of the last meeting
the minutes are in the usual folder. {who} has added the point about {town}.
my name is missing in the list, although I was there.
sorry, I took the list from the invitation. The second version is right.
thank you. Point four says May, but we agreed on June.
corrected as well. That was the last change, I hope.

Phone numbers
the numbers in {town} change on the first. The new list is with {who}.
do the old ones go on working for a while?
until the end of the month. After that there is an announcement.
then I will have the number on our letters changed. Is mine final?
yes, all numbers on the list are final.
`),
};
// A sentence that fits every affair. Not every message has one.
export const more = (pick, ...key) => {
  const p = (l, k) => pick(l, ...key, k);
  return p([
    () => `I spoke to {who} about it ${p(['yesterday', 'this morning', 'on the phone', 'last week', 'in the corridor'], 1)}.`, () => `The ticket is OPS-{ticket}${p(['', ', in case you need it', '. Please put your answer in there as well', '. {who} has it'], 1)}.`, () => `It is ${p(['noted', 'described'], 1)} in OPS-{ticket}.`,
    () => `I am ${p(['away', 'in {town}', 'in a training', 'on the late shift'], 1)} from ${p(['Tuesday', 'Wednesday', 'Thursday'], 2)}, so ${p(['please write', 'please call before that', '{who} can help you then'], 3)}.`, () => `If ${p(['anything is unclear', 'it is easier', 'you need more'], 1)}, ${p(['call me', 'I can come over', 'we can talk at noon', 'write to {who}'], 2)}.`,
    () => p(['Sorry for the late answer.', 'This is short, I am between two meetings.', '{who} is in copy.', 'I hope the week goes well for you.', 'Greetings from {who} as well.'], 1),
  ], 0)();
};
