# Development Guide

This guide covers development workflows for working with Lambda functions.

## Watch Mode (Recommended for Development)

Watch mode automatically rebuilds .NET Lambdas and restarts the simulator when you make changes.

### Start Watch Mode

```bash
npm run dev
```

Or with debug logging:

```bash
npm run dev:debug
```

### What Watch Mode Does

1. **Initial Build**: Builds all .NET Lambdas on startup
2. **Starts Simulator**: Launches the AppSync simulator
3. **Watches for Changes**:
   - `.cs` files (C# source code)
   - `.csproj` files (Project files)
   - `.js` files in `lambdas/` (JavaScript Lambdas)
   - `lambdas-config.json` (Configuration)
   - `schema.graphql` (GraphQL schema)
4. **Auto-Rebuild**: When .NET files change, automatically rebuilds the Lambda
5. **Auto-Reload**: Restarts the simulator after successful builds

### Watch Mode Output

```
🔍 Starting Lambda watch mode...

📦 Building 2 .NET Lambda(s) on startup...

🔨 Building lambdas/hello-dotnet/HelloDotNet.csproj...
✅ Built lambdas/hello-dotnet/HelloDotNet.csproj
🔨 Building lambdas/greeting-dotnet/GreetingLambda.csproj...
✅ Built lambdas/greeting-dotnet/GreetingLambda.csproj
✅ Initial build completed

🚀 Starting AppSync simulator...

👀 Watching: lambdas/hello-js
👀 Watching: lambdas/hello-dotnet
👀 Watching: lambdas/greeting-dotnet
👀 Watching: lambdas-config.json
👀 Watching: schema.graphql

✅ Watch mode active!
💡 Edit Lambda files to trigger rebuild and reload
🛑 Press Ctrl+C to stop
```

### Example Workflow

1. Start watch mode:
   ```bash
   npm run dev
   ```

2. Edit a .NET Lambda (e.g., `lambdas/greeting-dotnet/Function.cs`)

3. Save the file

4. Watch mode automatically:
   - Detects the change
   - Rebuilds the Lambda
   - Restarts the simulator

5. Test your changes immediately!

### Debouncing

Watch mode uses a 1-second debounce delay. This means:
- Multiple rapid changes are batched together
- Only one rebuild happens after you stop editing
- Prevents excessive rebuilds while typing

## Manual Development (Without Watch Mode)

If you prefer manual control:

### 1. Build Lambdas

```bash
# Build all .NET Lambdas
npm run build:all

# Or build individually
npm run build:dotnet
npm run build:greeting
```

### 2. Start Simulator

```bash
npm start
```

### 3. Make Changes

Edit your Lambda files

### 4. Rebuild and Restart

```bash
# Rebuild changed Lambda
npm run build:greeting

# Restart simulator (Ctrl+C then npm start)
npm start
```

## Development Tips

### Tip 1: Use Watch Mode for Active Development

Watch mode is ideal when you're actively developing and testing:
- Instant feedback on changes
- No need to manually rebuild
- Automatic error detection

### Tip 2: Use Manual Mode for Debugging

Manual mode is better when:
- Using VS Code debugger with breakpoints
- Need precise control over when to restart
- Investigating specific issues

### Tip 3: Check Build Errors

If watch mode shows build errors:
1. Fix the errors in your code
2. Save the file
3. Watch mode will automatically retry the build

### Tip 4: Monitor the Console

Watch mode shows:
- Which files changed
- Build progress
- Build errors
- Simulator status

### Tip 5: Use Debug Mode

Enable debug logging to see detailed information:

```bash
npm run dev:debug
```

This shows:
- Lambda invocations
- Event payloads
- Response data
- Detailed error messages

## File Watching Details

### Watched Files

Watch mode monitors these file types:

| File Type | Action | Example |
|-----------|--------|---------|
| `.cs` | Rebuild .NET Lambda | `Function.cs` |
| `.csproj` | Rebuild .NET Lambda | `HelloDotNet.csproj` |
| `.js` in `lambdas/` | Restart simulator | `index.js` |
| `lambdas-config.json` | Restart simulator | Configuration changes |
| `schema.graphql` | Restart simulator | Schema changes |

### Ignored Files

Watch mode ignores:
- `bin/` directories (build output)
- `obj/` directories (intermediate files)
- `node_modules/` directories
- Hidden files (starting with `.`)

## Troubleshooting Watch Mode

### Watch mode not detecting changes

**Problem**: Files change but watch mode doesn't react

**Solutions**:
1. Check if the file is in a watched directory
2. Ensure the file extension is supported
3. Try restarting watch mode
4. Check file permissions

### Build fails repeatedly

**Problem**: Watch mode keeps trying to build but fails

**Solutions**:
1. Fix the compilation errors in your code
2. Check that all dependencies are installed
3. Verify .NET SDK is installed and working
4. Try building manually: `npm run build:all`

### Simulator won't start

**Problem**: Watch mode builds successfully but simulator doesn't start

**Solutions**:
1. Check if port 20002 is already in use
2. Kill existing processes: `lsof -ti:20002 | xargs kill -9`
3. Check for errors in the console output
4. Try starting manually: `npm start`

### Too many rebuilds

**Problem**: Watch mode rebuilds too frequently

**Solutions**:
1. This is normal when editing files rapidly
2. The debounce delay (1 second) helps batch changes
3. Wait for the build to complete before making more changes
4. Consider using manual mode if this is disruptive

## Performance Considerations

### Build Time

- JavaScript Lambdas: Instant (no build needed)
- .NET Lambdas: 2-5 seconds per Lambda
- Multiple .NET Lambdas: Built sequentially

### Restart Time

- Simulator restart: 1-2 seconds
- Total cycle (build + restart): 3-7 seconds for .NET changes

### Resource Usage

Watch mode uses:
- File system watchers (minimal CPU)
- Node.js process (simulator)
- Dotnet build processes (during builds)

## Advanced Usage

### Custom Watch Configuration

To watch additional files or directories, edit `watch.js`:

```javascript
// Add custom watch paths
watch(join(__dirname, 'my-custom-dir'), { recursive: true }, (eventType, filename) => {
  // Handle changes
});
```

### Conditional Builds

Watch mode only rebuilds the specific Lambda that changed:
- Editing `lambdas/greeting-dotnet/Function.cs` only rebuilds greeting Lambda
- Editing `lambdas/hello-dotnet/Function.cs` only rebuilds hello Lambda

### Build Parallelization

Currently, .NET Lambdas are built sequentially. For faster builds with many Lambdas, consider:
- Using `dotnet build` with parallel options
- Building only changed Lambdas (already implemented)

## See Also

- [DEBUGGING.md](DEBUGGING.md) - Debugging guide
- [CONFIGURATION.md](CONFIGURATION.md) - Configuration guide
- [QUICK-START.md](QUICK-START.md) - Quick start guide
