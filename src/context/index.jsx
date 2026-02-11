import React, { useContext, createContext } from 'react';
import {
    useAccount,
    useConnect,
    useDisconnect,
    useWriteContract,
    useWaitForTransactionReceipt
} from 'wagmi';
import { injected } from 'wagmi/connectors';
import { readContract, waitForTransactionReceipt, writeContract } from '@wagmi/core';
import { parseEther, formatEther } from 'viem';
import { CONTRACT_ABI, CONTRACT_ADDRESS } from '../../CONSTANTS';
import { config } from '../wagmi';

const StateContext = createContext();

export const StateContextProvider = ({ children }) => {
    const { address, isConnected } = useAccount();
    const { connectAsync } = useConnect();
    const { disconnect } = useDisconnect();

    // We no longer need a manual contract instance state. 
    // We'll expose a truthy 'contract' value (just the address) so existing UI code (if (contract) ...) works.
    const contract = { address: CONTRACT_ADDRESS };

    // Connect to Wallet
    const connect = async () => {
        if (!isConnected) {
            try {
                const result = await connectAsync({ connector: injected() });
                return result.accounts[0];
            } catch (error) {
                console.error("Connection failed", error);
            }
        }
        return address;
    };

    // Create Campaign
    const publishCampaign = async (form) => {
        try {
            const result = await writeContract(config, {
                abi: CONTRACT_ABI,
                address: CONTRACT_ADDRESS,
                functionName: 'createCampaign',
                args: [
                    address, // owner
                    form.title,
                    form.description,
                    parseEther(form.target),
                    Math.floor(new Date(form.deadline).getTime() / 1000),
                    form.image
                ],
            });
            console.log("Contract call success", result);

            // Wait for transaction to finish
            await waitForTransactionReceipt(config, { hash: result });
            console.log("Transaction success");
        } catch (error) {
            console.error("Contract call failure", error);
        }
    };

    // Get Campaigns
    const getCampaigns = async () => {
        try {
            // Use readContract from wagmi core actions with the config
            const campaigns = await readContract(config, {
                abi: CONTRACT_ABI,
                address: CONTRACT_ADDRESS,
                functionName: 'getCampaigns',
            });

            const parsedCampaigns = campaigns.map((campaign, i) => ({
                owner: campaign.owner,
                title: campaign.title,
                description: campaign.description,
                target: formatEther(campaign.target.toString()),
                deadline: Number(campaign.deadline),
                amountCollected: formatEther(campaign.amountCollected.toString()),
                image: campaign.image,
                pId: Number(campaign.id)
            }));

            return parsedCampaigns;
        } catch (error) {
            console.log("Error fetching campaigns", error);

            // Fallback for when getCampaigns isn't available (old contract?)
            // or if we just want to be robust (though current user says "forget the old code")
            // We'll stick to the requested primary path first. 
            // If the user insists on forgetting old code, we assume the new contract supports getCampaigns.
            return [];
        }
    };

    const getDonators = async (pId) => {
        try {
            const donations = await readContract(config, {
                abi: CONTRACT_ABI,
                address: CONTRACT_ADDRESS,
                functionName: 'getDonators',
                args: [pId]
            });

            const numberOfDonations = donations[0].length;
            const parsedDonations = [];

            for (let i = 0; i < numberOfDonations; i++) {
                parsedDonations.push({
                    donator: donations[0][i],
                    donation: formatEther(donations[1][i].toString())
                })
            }

            return parsedDonations;
        } catch (error) {
            console.error("Error fetching donators", error);
            return [];
        }
    }

    const donate = async (pId, amount) => {
        try {
            const result = await writeContract(config, {
                abi: CONTRACT_ABI,
                address: CONTRACT_ADDRESS,
                functionName: 'donateToCampaign',
                args: [pId],
                value: parseEther(amount)
            });
            return await waitForTransactionReceipt(config, { hash: result });
        } catch (error) {
            console.error("Donation failed", error);
        }
    }

    return (
        <StateContext.Provider
            value={{
                address,
                contract,
                connect,
                disconnect,
                createCampaign: publishCampaign,
                getCampaigns,
                getDonators,
                donate
            }}
        >
            {children}
        </StateContext.Provider>
    );
};

export const useStateContext = () => useContext(StateContext);
