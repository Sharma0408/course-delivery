# AI prompts

The prompts you actually used, in the order you used them, grouped by what you were trying to achieve. For each significant one: what you asked, what you got back, and what you had to correct.

Include at least one prompt that produced something wrong, and what you did about it.

If you did not use AI at all, say so here, and describe your process instead.

I used Claude as a step-by-step guide throughout the project because I wanted to understand the implementation rather than simply generate the entire application. I typed or pasted the code myself, reviewed the files before committing, and manually tested each feature using Postman.

## <What you were trying to achieve>
1. To understand the project and choosing the technology stack

### Prompt
I have a project with a problem statement containing 10 parts. I want you to analyze it completely and guide me through building the project and help with the business logic.
Please follow these instructions:
Read the problem statement and explain all 10 parts in simple language.

### What you got
Claude helped me break the problem statement into smaller tasks and suggested a python development approach. 
### What you corrected
After sharing my resume, I explored using Java because of my previous experience with it during the IRCTC internship. However, after evaluating the project requirements and comparing both approaches, I felt that the MERN stack was a better fit for this project. Therefore, I decided to proceed with MERN.

## <What you were trying to achieve>
2. Developing a plan

### Prompt
Create a step by step plan covering all requirements and guide me through it.
Explain what we are doing, why we are doing it, and how the code works.
Help me test each module and fix errors before moving forward.
Do not dump all the code at once. Work interactively and wait for me to complete each step.
### What you got
A structured, step-by-step development guide divided into different parts: frontend development, backend development, database integration, testing, and deployment based on the 10 requirements.

### What you corrected
I instructed it to remind me to commit my code regularly, as it had not been doing so earlier.

## <What you were trying to achieve>
3. Implementing the Required Features

### Prompt
eg:
- Lets start with step 1
- I have completed and tested step 3. Lets continue to step 4.
### What you got
I received step-by-step explanations and implementation guidance for:

- User accounts, authentication, and roles.
- Course creation, archiving, and restoration.
- Activity logs and comments.
- Lessons and publishing rules.
- Enrollment and progress tracking.
- Course search, filtering, sorting, and pagination.
- Bulk enrollment and CSV export.
- Inactivity alerts and dashboard.
- React frontend screens.
### What you corrected
I asked follow-up questions whenever instructions were unclear. I also checked code behaviour using Postman and MongoDB Compass before moving to the next feature.

## <What you were trying to achieve>
4. Improvement and updating

### Prompt
Analyze the READ.md again and review the remaining requirements and guide me through deployment and documentation.
### What you got
Claude helped identify the remaining work and with deployment, and helped with the project documentation.
### What you corrected
The first deployment displayed a white screen because of a JavaScript error (`ReferenceError: z is not defined`). I checked the browser console, identified the issue, and corrected it before proceeding.

##  Where the AI Was Wrong and What I Did About It
###  1: Incorrect Technology Suggestion

**Prompt:** Asked for a suitable technology stack for the project.

**What I got:** The initial suggestion was Python and FastAPI.

**What I corrected:** I shared my resume and discussed my existing experience. I eventually selected the MERN stack.

### 2: Incorrect Diagnosis of a Database Error

**What I got:** When user registration returned a 500 error, Claude initially suggested that the request body was not being read correctly.

**What I corrected:** I checked the server terminal and found the actual error: `Invalid namespace specified: /coursehub.users`. My MongoDB connection string contained a double slash (`.net//coursehub`). I corrected the `.env` file, which resolved the issue.

##  What I Checked Myself

I did not rely only on AI-generated explanations. I manually verified the implementation throughout development.

- Tested API endpoints using Postman.
- Checked database records using MongoDB Compass.
- Checked role-based access by attempting instructor operations with a learner account.
- Reviewed the code before committing changes to GitHub.