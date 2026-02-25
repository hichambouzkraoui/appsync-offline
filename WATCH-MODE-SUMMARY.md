# Watch Mode Summary

## What is Watch Mode?

Watch mode is a development tool that automatically:
1. Builds .NET Lambdas when you change them
2. Restarts the simulator after successful builds
3. Monitors JavaScript Lambda changes
4. Reloads on configuration changes

## Quick Start

```bash
npm run dev
```

That's it! Now edit any Lambda file and watch it automatically rebuild and reload.

## What Gets Watched?

| File Type | Location | Action |
|-----------|----------|--------|
| `.cs` files | `lambdas/*/` | Rebuild .NET Lambda → Restart |
| `.csproj` files | `lambdas/*/` | Rebuild .NET Lambda → Restart |
| `.js` files | `lambdas/*/` | Restart simulator |
| `lambdas-config.json` | Root | Restart simulator |
| `schema.graphql` | Root | Restart simulator |

## Features

### 🔨 Automatic Builds
- Detects which Lambda changed
- Only rebuilds that specific Lambda
- Shows build progress and errors

### 🔄 Smart Reloading
- Restarts simulator after successful builds
- Skips restart if build fails
- Preserves your terminal output

### ⏱️ Debouncing
- Waits 1 second after last change
- Batches multiple rapid changes
- Prevents excessive rebuilds

### 📊 Clear Feedback
```
📝 Changed: Function.cs
🔨 Building lambdas/greeting-dotnet/GreetingLambda.csproj...
✅ Built lambdas/greeting-dotnet/GreetingLambda.csproj
✅ All builds completed

🔄 Restarting simulator...
🚀 Starting AppSync simulator...
✅ AppSync Simulator started successfully!
```

## Example Workflow

1. **Start watch mode:**
   ```bash
   npm run dev
   ```

2. **Edit a Lambda:**
   ```bash
   # Edit lambdas/greeting-dotnet/Function.cs
   # Change "Hello" to "Greetings"
   ```

3. **Save the file**

4. **Watch the magic:**
   ```
   📝 Changed: Function.cs
   🔨 Building...
   ✅ Built
   🔄 Restarting simulator...
   ✅ Simulator started!
   ```

5. **Test immediately:**
   ```bash
   curl -X POST http://localhost:20002/graphql \
     -H "Content-Type: application/json" \
     -H "x-api-key: da2-fakeApiId123456" \
     -d '{"query":"{ greetPerson(name: \"John\") }"}'
   ```

## Commands

```bash
# Start watch mode
npm run dev

# Start watch mode with debug logging
npm run dev:debug

# Stop watch mode
# Press Ctrl+C
```

## Benefits

✅ **Faster Development**: No manual rebuilds
✅ **Immediate Feedback**: See changes instantly
✅ **Error Detection**: Build errors shown immediately
✅ **Less Context Switching**: Stay in your editor
✅ **Consistent**: Same workflow for all Lambdas

## When to Use

### Use Watch Mode When:
- Actively developing Lambda functions
- Making frequent changes
- Testing different implementations
- Iterating on features

### Use Manual Mode When:
- Debugging with breakpoints
- Need precise control
- Running in CI/CD
- Production deployments

## Troubleshooting

### Changes not detected?
- Check file is in `lambdas/` directory
- Verify file extension (`.cs`, `.js`, etc.)
- Restart watch mode

### Build errors?
- Fix the errors in your code
- Save the file again
- Watch mode will retry automatically

### Port already in use?
```bash
lsof -ti:20002 | xargs kill -9
npm run dev
```

## See Also

- [DEVELOPMENT.md](DEVELOPMENT.md) - Full development guide
- [DEBUGGING.md](DEBUGGING.md) - Debugging tips
- [QUICK-START.md](QUICK-START.md) - Getting started
