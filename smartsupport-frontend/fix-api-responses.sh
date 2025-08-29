#!/bin/bash

# Script to fix all files expecting old ApiResponse format for conversations

echo "Fixing API response handling in all TypeScript files..."

# Fix all files that reference conversationResponse.status or response.status for conversations
files=(
    "src/components/admin/AdminDashboard.tsx"
    "src/components/dashboard/BusinessDashboard.tsx" 
    "src/components/agent/AgentDashboard.tsx"
    "src/pages/AgentChatPage.tsx"
    "src/components/AgentChatInterface.tsx"
)

for file in "${files[@]}"; do
    if [ -f "$file" ]; then
        echo "Fixing $file..."
        
        # Replace conversationResponse.status && conversationResponse.data patterns
        sed -i 's/if (conversationResponse\.status && conversationResponse\.data) {/# Conversation API now returns data directly\n      let allConversations: Conversation[] = [];\n      if ('\''results'\'' in conversationResponse) {\n        allConversations = conversationResponse.results;\n      } else if (Array.isArray(conversationResponse)) {\n        allConversations = conversationResponse;\n      }\n      if (allConversations.length > 0) {/g' "$file"
        
        # Replace conversationResponse.data references
        sed -i 's/conversationResponse\.data/allConversations/g' "$file"
        
        # Replace response.status patterns for conversations
        sed -i 's/if (response\.status)/# API returns data directly/g' "$file"
        sed -i 's/response\.data\.results/response.results/g' "$file"
        sed -i 's/Array\.isArray(response\.data)/Array.isArray(response)/g' "$file"
        
    else
        echo "Warning: $file not found"
    fi
done

echo "API response fixing complete!"
