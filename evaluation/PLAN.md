# Evaluation plan

## 1. Facet

F3 : From the 3D model to the real building

Our group will cover that a visitor can see the E-kiosk display and can find a room on the 3D model and can decide which way to walk so the visitor can reach the room the visitor wants to go to

## 2. Divergent model

### 2.1 How kiosk visitors differ

At least five dimensions along which the people in the Lantai 1 lobby differ, as they matter for your facet.

| # | Dimension | Values it can take | Why it matters for this facet |
|:-:|---|---|---|
| D1 | Familiarity with the Building | First Time / Occasional / Often | First Timer needs to understand where they are and where to navigate with |
| D2 | Experience in using 3D Maps | First Time / Occasional / Often | First Timer needs to experience the controls first to understand how to use it before even get the information they wanted |
| D3 | Destination Complexity | Same floor / Different Floor | Visitor arriving to a new floor the visitor need to remember the destination |
| D4 | Language Barrier | Native Speaker / Limited | Native Speaker have an advantage of knowing what the words mean, people with limited or no understanding needs more time to know what the words mean |
| D5 | Time Availability | Limited / Available | The E-Kiosks needs time to understand and use, a person in hurry might not have the time to understand where the destination is |

### 2.2 Model visitors

| Code | Model visitor, one sentence | Dimension values |
|:-:|---|---|
| M1 | A technologically challenged Person in a hurry trying to find a classroom in the building | D1 First Time, D2 First Time, D3 Same Floor, D4 Native, D5 Limited |
| M2 | An Indonesian Informatics Student with a lot of time to spare and occasionally use 3D map wanting to know where any Lab is | D1 Often, D2 Occasional, D3 Different Floor, D4 Native, D5 Available |
| M3 | A Visitor that want to know where the lecturer lounge is | D1 First Time, D2 Often, D3 Different Floor, D4 Limited, D5 Available|

### 2.3 Candidate research questions

1. Can the technologically challenged Person use the E-Kiosks and find out where the toilet is in a short time
2. Is the information presented by the E-Kiosks Comprehensible enough to get the information across
3. Is the navigational information presented easy enough to understand so a First Timer can easy to locate the destination

### 2.4 The question you chose, and why

Primary Research Question: Q1 "Can the technologically challenged Person use the E-Kiosks and find out where the toilet is in a short time"

Reason : Because its aligns perfectly with our F3 Facet From the 3D model to the real building. The others doesnt really corrrelate with the facet enough

### 2.5 Ambiguity log

At least three things that could be read two ways, and the rule you decided now so that you do not decide it later when you have seen the data.

| # | Ambiguity | Decision rule, fixed before the study |
|:-:|---|---|
| A1 | A visitor finds the right room and floor without using the E-Kiosks | Counts as FAIL = 0 |
| A2 | A visitor uses the E-Kiosks but makes a mistake(in navigation or memory) in the process but still arrive at their destination | Counts as PARTIAL = 0.5 |
| A3 | A visitor never found their destination | Counts as FAIL  = 0 | 



## 3. Study design

**Method family:** Insight-Based 

**Lam et al. (2012) scenario:** This scenario helps us how people think when they need to find a place based from the E-Kiosk 

**Setting:** Kiosk and Phone and TV display in Lab GIGA

**Conditions and order:** One condition, using the web version kiosk, testing the user insight when they are not in the actual place, order is T1-T2-T3

**Who you will recruit, and how you will reach at least two of your model visitors:** We will ask consenting adults to participate in the study with ages above >18, We aim for M2 and M1 model Visitors, we will reach them by asking them through whatsapp.

**Planned number of main sessions:**  8 session

**Session length**: ±7 minutes

## 4. Tasks

At least three. Write the correct answer and the success rule **now**.

| Task | What you say to the participant (in Bahasa Indonesia, as you will say it) | Correct answer | Success rule (1 / 0.5 / 0) | What counts as an error |
|:-:|---|---|---|---|
| T1 | Dengan melihat model gedung saja, Apakah Kamu bisa menentukan dimana tujuan kamu? | Iya, saya bisa [ROOM NAME, FLOOR, BUILDING] | 1: They can find their destination and can reliably say where it is. 0.5: They can find their destination but cannot reliably say where it is. 0: They cannot find their destination. | Wrong floor, Wrong room name, Wrong Building |
| T2 | Anggap saja kita berada di [FLOOR] dan [ROOM NAME] Bagaimana kita ke [DIFFERENT ROOM NAME]? |Untuk ke [DIFFERENT ROOM NAME], maka harus [ACCURATELY PINPOINT ROUTE.] |  1: Accurately and correctly name the different room name and the route to go there. 0.5: Accuratetly but incorectly name the different room name and route to go there. 0: can't find the way. |They gave the wrong direction, wrong room name, or wrong
| T3 | Dari E-kiosk, apakah anda bisa menentukan lokasi anda sekarang?| Iya, saya bisa [LOCATION] | 1: They can find their location and can reliably say where it is. 0.5: They can find their location but cannot reliably say where it is. 0: They cannot find their location. | Wrong location, Wrong description |

## 5. Measures

| Measure | Type (performance, subjective, qualitative) | How it is taken | Column it goes in |
|---|---|---|---|
| Task success | performance | by the rule in section 4 | `trials.success` |
| Task Time | Perfomance|stopwatch(in seconds)|`trials.time`|
| Errors| Performance| Count of errors made during the task|`trials.errors`|
| Single Ease Question (SEQ) | Subjective | After each task, ask the participant to rate how easy or difficult the task was on a 7-point scale (1 = very hard, 7 = very easy) | `trials.SEQ` |
|Observation| Qualitative | Note any observations about the participant's behavior, such as confusion, hesitation, or frustration | `trials.observation` |
